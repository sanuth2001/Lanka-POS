import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProductSchema, insertPromotionSchema, type CreateSaleRequest, type CreateSaleResponse } from "@shared/schema";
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
        costPrice: req.body.cost_price ?? req.body.costPrice ?? null,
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
      
      if (req.body.name !== undefined) {
        if (typeof req.body.name !== 'string' || req.body.name.trim() === '') {
          return res.status(400).json({ error: "Name must be a non-empty string" });
        }
        updates.name = req.body.name.trim();
      }
      
      if (req.body.price !== undefined) {
        const priceStr = String(req.body.price);
        if (!/^-?\d+(\.\d+)?$/.test(priceStr)) {
          return res.status(400).json({ error: "Price must be a valid number" });
        }
        const price = parseFloat(priceStr);
        if (isNaN(price) || price < 0) {
          return res.status(400).json({ error: "Price must be a valid positive number" });
        }
        updates.price = price;
      }
      
      if (req.body.stockQty !== undefined || req.body.stock_qty !== undefined) {
        const stockStr = String(req.body.stockQty ?? req.body.stock_qty);
        if (!/^\d+$/.test(stockStr)) {
          return res.status(400).json({ error: "Stock quantity must be a valid non-negative integer" });
        }
        const stockQty = parseInt(stockStr, 10);
        if (isNaN(stockQty) || stockQty < 0) {
          return res.status(400).json({ error: "Stock quantity must be a valid non-negative integer" });
        }
        updates.stockQty = stockQty;
      }
      
      if (req.body.image !== undefined) {
        updates.image = req.body.image || null;
      }
      
      if (req.body.category !== undefined) {
        updates.category = typeof req.body.category === 'string' && req.body.category.trim() 
          ? req.body.category.trim() 
          : null;
      }
      
      if (req.body.costPrice !== undefined || req.body.cost_price !== undefined) {
        const costPriceVal = req.body.costPrice ?? req.body.cost_price;
        if (costPriceVal !== null && costPriceVal !== undefined) {
          const costPriceStr = String(costPriceVal);
          if (!/^-?\d+(\.\d+)?$/.test(costPriceStr)) {
            return res.status(400).json({ error: "Cost price must be a valid number" });
          }
          const costPrice = parseFloat(costPriceStr);
          if (isNaN(costPrice) || costPrice < 0) {
            return res.status(400).json({ error: "Cost price must be a valid positive number" });
          }
          updates.costPrice = costPrice;
        } else {
          updates.costPrice = null;
        }
      }
      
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

  // Get sale items for a specific sale
  app.get("/api/sales/:id/items", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid sale ID" });
      }
      const items = await storage.getSaleItems(id);
      res.json(items);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sale items" });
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
      // Aggregate quantities by product (including free items)
      const productQtyMap = new Map<number, number>();
      let totalAmount = 0;
      
      for (const item of body.items) {
        const isFreeItem = (item as { is_free_item?: number }).is_free_item ?? 0;
        const currentQty = productQtyMap.get(item.product_id) || 0;
        productQtyMap.set(item.product_id, currentQty + item.qty);
        
        // Only add to total for non-free items
        if (!isFreeItem) {
          const lineTotal = item.qty * item.unit_price;
          totalAmount += lineTotal;
        }
      }
      
      // Validate stock for all products (including free items)
      const productUpdates: Array<{ productId: number; newStock: number }> = [];
      
      for (const [productId, totalQty] of productQtyMap.entries()) {
        const product = await storage.getProduct(productId);
        if (!product) {
          return res.status(400).json({ error: `Invalid product_id: ${productId}` });
        }
        
        if (product.stockQty < totalQty) {
          return res.status(400).json({ 
            error: `Insufficient stock for ${product.name}. Available: ${product.stockQty}, Requested: ${totalQty}` 
          });
        }
        
        productUpdates.push({
          productId,
          newStock: product.stockQty - totalQty,
        });
      }
      
      // Generate invoice number and timestamp
      const now = new Date();
      const invoiceNo = `INV-${Date.now()}`;
      const date = now.toISOString().split('T')[0];
      const timestamp = now.toISOString();
      
      // Create sale
      const sale = await storage.createSale({
        invoiceNo,
        date,
        timestamp,
        shopId: body.shop_id,
        agentId: body.agent_id,
        totalAmount,
      });
      
      // Create sale items and deduct stock
      for (const item of body.items) {
        const product = await storage.getProduct(item.product_id);
        const lineTotal = item.qty * item.unit_price;
        const isFreeItem = (item as { is_free_item?: number }).is_free_item ?? 0;
        await storage.createSaleItem({
          saleId: sale.id,
          productId: item.product_id,
          qty: item.qty,
          unitPrice: item.unit_price,
          costPrice: product?.costPrice ?? null,
          lineTotal,
          isFreeItem,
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

  // Get all promotions
  app.get("/api/promotions", async (_req, res) => {
    try {
      const promotions = await storage.getPromotions();
      res.json(promotions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch promotions" });
    }
  });

  // Get active promotion for a specific product
  app.get("/api/promotions/product/:productId", async (req, res) => {
    try {
      const productId = parseInt(req.params.productId);
      if (isNaN(productId)) {
        return res.status(400).json({ error: "Invalid product ID" });
      }
      const promotion = await storage.getPromotionByProduct(productId);
      res.json(promotion || null);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch promotion" });
    }
  });

  // Create new promotion
  app.post("/api/promotions", async (req, res) => {
    try {
      const validatedData = insertPromotionSchema.parse({
        productId: req.body.product_id ?? req.body.productId,
        buyQty: req.body.buy_qty ?? req.body.buyQty,
        freeQty: req.body.free_qty ?? req.body.freeQty,
        isActive: req.body.is_active ?? req.body.isActive ?? 1,
      });
      
      // Verify product exists
      const product = await storage.getProduct(validatedData.productId);
      if (!product) {
        return res.status(400).json({ error: "Invalid product_id" });
      }
      
      const promotion = await storage.createPromotion(validatedData);
      res.status(201).json(promotion);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid promotion data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create promotion" });
      }
    }
  });

  // Update promotion
  app.patch("/api/promotions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid promotion ID" });
      }
      
      const updates: Record<string, unknown> = {};
      
      if (req.body.productId !== undefined || req.body.product_id !== undefined) {
        updates.productId = req.body.productId ?? req.body.product_id;
      }
      if (req.body.buyQty !== undefined || req.body.buy_qty !== undefined) {
        updates.buyQty = req.body.buyQty ?? req.body.buy_qty;
      }
      if (req.body.freeQty !== undefined || req.body.free_qty !== undefined) {
        updates.freeQty = req.body.freeQty ?? req.body.free_qty;
      }
      if (req.body.isActive !== undefined || req.body.is_active !== undefined) {
        updates.isActive = req.body.isActive ?? req.body.is_active;
      }
      
      const promotion = await storage.updatePromotion(id, updates);
      if (!promotion) {
        return res.status(404).json({ error: "Promotion not found" });
      }
      res.json(promotion);
    } catch (error) {
      res.status(500).json({ error: "Failed to update promotion" });
    }
  });

  // Delete promotion
  app.delete("/api/promotions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid promotion ID" });
      }
      
      const deleted = await storage.deletePromotion(id);
      if (!deleted) {
        return res.status(404).json({ error: "Promotion not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete promotion" });
    }
  });

  // Get profit report
  app.get("/api/profit-report", async (_req, res) => {
    try {
      const sales = await storage.getSales(100);
      const products = await storage.getProducts();
      const productMap = new Map(products.map(p => [p.id, p]));
      
      let totalRevenue = 0;
      let totalCost = 0;
      let totalProfit = 0;
      const productProfits: Array<{
        productId: number;
        productName: string;
        qtySold: number;
        revenue: number;
        cost: number;
        profit: number;
      }> = [];
      const productProfitMap = new Map<number, typeof productProfits[0]>();
      
      // Calculate profit from each sale item
      for (const sale of sales) {
        const items = await storage.getSaleItems(sale.id);
        for (const item of items) {
          const product = productMap.get(item.productId);
          if (!product) continue;
          
          const revenue = item.isFreeItem ? 0 : item.lineTotal;
          const cost = (item.costPrice ?? product.costPrice ?? 0) * item.qty;
          const profit = revenue - cost;
          
          totalRevenue += revenue;
          totalCost += cost;
          totalProfit += profit;
          
          // Aggregate by product
          const existing = productProfitMap.get(item.productId);
          if (existing) {
            existing.qtySold += item.qty;
            existing.revenue += revenue;
            existing.cost += cost;
            existing.profit += profit;
          } else {
            productProfitMap.set(item.productId, {
              productId: item.productId,
              productName: product.name,
              qtySold: item.qty,
              revenue,
              cost,
              profit,
            });
          }
        }
      }
      
      // Convert to array and sort by profit
      const productProfitList = Array.from(productProfitMap.values())
        .sort((a, b) => b.profit - a.profit);
      
      res.json({
        totalRevenue,
        totalCost,
        totalProfit,
        profitMargin: totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0,
        salesCount: sales.length,
        productProfits: productProfitList,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to generate profit report" });
    }
  });

  return httpServer;
}
