import { pgTable, text, integer, real, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Shops table
export const shops = pgTable("shops", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").notNull(),
});

export const insertShopSchema = createInsertSchema(shops).omit({ id: true });
export type InsertShop = z.infer<typeof insertShopSchema>;
export type Shop = typeof shops.$inferSelect;

// Agents table
export const agents = pgTable("agents", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  shopId: integer("shop_id").notNull(),
});

export const insertAgentSchema = createInsertSchema(agents).omit({ id: true });
export type InsertAgent = z.infer<typeof insertAgentSchema>;
export type Agent = typeof agents.$inferSelect;

// Products table
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  price: real("price").notNull(),
  costPrice: real("cost_price"),
  stockQty: integer("stock_qty").notNull(),
  image: text("image"),
  category: text("category"),
});

export const insertProductSchema = createInsertSchema(products).omit({ id: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

// Sales table
export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  invoiceNo: text("invoice_no").notNull(),
  date: text("date").notNull(),
  timestamp: text("timestamp").notNull(),
  shopId: integer("shop_id").notNull(),
  agentId: integer("agent_id").notNull(),
  totalAmount: real("total_amount").notNull(),
});

export const insertSaleSchema = createInsertSchema(sales).omit({ id: true });
export type InsertSale = z.infer<typeof insertSaleSchema>;
export type Sale = typeof sales.$inferSelect;

// Sale items table
export const saleItems = pgTable("sale_items", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id").notNull(),
  productId: integer("product_id").notNull(),
  qty: integer("qty").notNull(),
  unitPrice: real("unit_price").notNull(),
  costPrice: real("cost_price"),
  lineTotal: real("line_total").notNull(),
  isFreeItem: integer("is_free_item").default(0),
});

export const insertSaleItemSchema = createInsertSchema(saleItems).omit({ id: true });
export type InsertSaleItem = z.infer<typeof insertSaleItemSchema>;
export type SaleItem = typeof saleItems.$inferSelect;

// Promotions table - Buy X Get Y Free
export const promotions = pgTable("promotions", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  buyQty: integer("buy_qty").notNull(),
  freeQty: integer("free_qty").notNull(),
  isActive: integer("is_active").default(1),
});

export const insertPromotionSchema = createInsertSchema(promotions).omit({ id: true });
export type InsertPromotion = z.infer<typeof insertPromotionSchema>;
export type Promotion = typeof promotions.$inferSelect;

// Request/Response types for API
export interface CreateSaleRequest {
  shop_id: number;
  agent_id: number;
  items: Array<{
    product_id: number;
    qty: number;
    unit_price: number;
  }>;
}

export interface CreateSaleResponse {
  invoice_no: string;
  total_amount: number;
  currency: string;
}

// Extended types for UI
export interface SaleWithDetails extends Sale {
  shopName: string;
  agentName: string;
  timestamp: string;
}

export interface LineItem {
  productId: number;
  productName: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  isFreeItem?: boolean;
}

// Promotion with product name for display
export interface PromotionWithProduct extends Promotion {
  productName: string;
}
