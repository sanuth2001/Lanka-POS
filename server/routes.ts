import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProductSchema, type CreateSaleRequest, type CreateSaleResponse } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Get all shops
  app.get("/api/shops", async (_req, res) => {
    try {
      const shops = await storage.getShops();
      res.json(shops);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch shops" });
    }
  });

  // Get all agents
  app.get("/api/agents", async (_req, res) => {
    try {
      const agents = await storage.getAgents();
      res.json(agents);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch agents" });
    }
  });

  // Get all products
  app.get("/api/products", async (_req, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  // Get all categories
  app.get("/api/categories", async (_req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  // Create new product
  app.post("/api/products", async (req, res) => {
    try {
      const validatedData = insertProductSchema.parse({
        name: req.body.name,
        price: req.body.price,
        stockQty: req.body.stock_qty ?? req.body.stockQty,
        image: req.body.image,
        category: req.body.category,
      });
      const product = await storage.createProduct(validatedData);
      res.status(201).json(product);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid product data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create product" });
      }
    }
  });

  // Update product
  app.patch("/api/products/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid product ID" });
      }
      
      const updates: Record<string, unknown> = {};
      if (req.body.name !== undefined) updates.name = req.body.name;
      if (req.body.price !== undefined) updates.price = req.body.price;
      if (req.body.stockQty !== undefined) updates.stockQty = req.body.stockQty;
      if (req.body.stock_qty !== undefined) updates.stockQty = req.body.stock_qty;
      if (req.body.image !== undefined) updates.image = req.body.image;
      if (req.body.category !== undefined) updates.category = req.body.category;
      
      const product = await storage.updateProduct(id, updates);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to update product" });
    }
  });

  // Delete product
  app.delete("/api/products/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid product ID" });
      }
      
      const deleted = await storage.deleteProduct(id);
      if (!deleted) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  // Get all sales (latest 50)
  app.get("/api/sales", async (_req, res) => {
    try {
      const sales = await storage.getSales(50);
      res.json(sales);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sales" });
    }
  });

  // Create new sale
  app.post("/api/sales", async (req, res) => {
    try {
      const body = req.body as CreateSaleRequest;
      
      // Validate request
      if (!body.shop_id || !body.agent_id || !body.items || body.items.length === 0) {
        return res.status(400).json({ error: "Invalid sale data: shop_id, agent_id, and items are required" });
      }
      
      // Verify shop exists
      const shop = await storage.getShop(body.shop_id);
      if (!shop) {
        return res.status(400).json({ error: "Invalid shop_id" });
      }
      
      // Verify agent exists
      const agent = await storage.getAgent(body.agent_id);
      if (!agent) {
        return res.status(400).json({ error: "Invalid agent_id" });
      }
      
      // Calculate total and validate stock
      let totalAmount = 0;
      const productUpdates: Array<{ productId: number; newStock: number }> = [];
      
      for (const item of body.items) {
        const product = await storage.getProduct(item.product_id);
        if (!product) {
          return res.status(400).json({ error: `Invalid product_id: ${item.product_id}` });
        }
        
        if (product.stockQty < item.qty) {
          return res.status(400).json({ 
            error: `Insufficient stock for ${product.name}. Available: ${product.stockQty}, Requested: ${item.qty}` 
          });
        }
        
        const lineTotal = item.qty * item.unit_price;
        totalAmount += lineTotal;
        productUpdates.push({
          productId: item.product_id,
          newStock: product.stockQty - item.qty,
        });
      }
      
      // Generate invoice number
      const invoiceNo = `INV-${Date.now()}`;
      const date = new Date().toISOString().split('T')[0];
      
      // Create sale
      const sale = await storage.createSale({
        invoiceNo,
        date,
        shopId: body.shop_id,
        agentId: body.agent_id,
        totalAmount,
      });
      
      // Create sale items and deduct stock
      for (const item of body.items) {
        const lineTotal = item.qty * item.unit_price;
        await storage.createSaleItem({
          saleId: sale.id,
          productId: item.product_id,
          qty: item.qty,
          unitPrice: item.unit_price,
          lineTotal,
        });
      }
      
      // Update product stock
      for (const update of productUpdates) {
        await storage.updateProductStock(update.productId, update.newStock);
      }
      
      const response: CreateSaleResponse = {
        invoice_no: invoiceNo,
        total_amount: totalAmount,
        currency: "LKR",
      };
      
      res.status(201).json(response);
    } catch (error) {
      console.error("Error creating sale:", error);
      res.status(500).json({ error: "Failed to create sale" });
    }
  });

  return httpServer;
}
