import type { 
  Shop, InsertShop, 
  Agent, InsertAgent, 
  Product, InsertProduct, 
  Sale, InsertSale,
  SaleItem, InsertSaleItem,
  SaleWithDetails,
  Promotion, InsertPromotion, PromotionWithProduct
} from "@shared/schema";

export interface IStorage {
  // Shops
  getShops(): Promise<Shop[]>;
  getShop(id: number): Promise<Shop | undefined>;
  createShop(shop: InsertShop): Promise<Shop>;
  
  // Agents
  getAgents(): Promise<Agent[]>;
  getAgent(id: number): Promise<Agent | undefined>;
  getAgentsByShop(shopId: number): Promise<Agent[]>;
  createAgent(agent: InsertAgent): Promise<Agent>;
  
  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<boolean>;
  updateProductStock(id: number, qty: number): Promise<Product | undefined>;
  getCategories(): Promise<string[]>;
  
  // Sales
  getSales(limit?: number): Promise<SaleWithDetails[]>;
  getSale(id: number): Promise<Sale | undefined>;
  createSale(sale: InsertSale): Promise<Sale>;
  
  // Sale Items
  createSaleItem(item: InsertSaleItem): Promise<SaleItem>;
  getSaleItems(saleId: number): Promise<SaleItem[]>;
  
  // Promotions
  getPromotions(): Promise<PromotionWithProduct[]>;
  getPromotion(id: number): Promise<Promotion | undefined>;
  getPromotionByProduct(productId: number): Promise<Promotion | undefined>;
  createPromotion(promotion: InsertPromotion): Promise<Promotion>;
  updatePromotion(id: number, promotion: Partial<InsertPromotion>): Promise<Promotion | undefined>;
  deletePromotion(id: number): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private shops: Map<number, Shop>;
  private agents: Map<number, Agent>;
  private products: Map<number, Product>;
  private sales: Map<number, Sale>;
  private saleItems: Map<number, SaleItem>;
  private promotions: Map<number, Promotion>;
  
  private shopIdCounter: number;
  private agentIdCounter: number;
  private productIdCounter: number;
  private saleIdCounter: number;
  private saleItemIdCounter: number;
  private promotionIdCounter: number;

  constructor() {
    this.shops = new Map();
    this.agents = new Map();
    this.products = new Map();
    this.sales = new Map();
    this.saleItems = new Map();
    this.promotions = new Map();
    
    this.shopIdCounter = 1;
    this.agentIdCounter = 1;
    this.productIdCounter = 1;
    this.saleIdCounter = 1;
    this.saleItemIdCounter = 1;
    this.promotionIdCounter = 1;
    
    this.seedData();
  }
  
  private seedData() {
    // Seed shops
    const shop1: Shop = { id: this.shopIdCounter++, name: "Main Shop Colombo", city: "Colombo" };
    const shop2: Shop = { id: this.shopIdCounter++, name: "Kandy Branch", city: "Kandy" };
    this.shops.set(shop1.id, shop1);
    this.shops.set(shop2.id, shop2);
    
    // Seed agents
    const agent1: Agent = { id: this.agentIdCounter++, name: "Nimal", phone: "0771234567", shopId: 1 };
    const agent2: Agent = { id: this.agentIdCounter++, name: "Kumari", phone: "0719876543", shopId: 2 };
    this.agents.set(agent1.id, agent1);
    this.agents.set(agent2.id, agent2);
    
    // Seed products with categories and cost prices
    const seedProducts: Array<Omit<Product, 'id'>> = [
      { name: "Rice 5kg", price: 1200, costPrice: 1050, stockQty: 50, image: "rice", category: "Groceries" },
      { name: "Sugar 1kg", price: 250, costPrice: 210, stockQty: 100, image: "sugar", category: "Groceries" },
      { name: "Milk Powder 400g", price: 950, costPrice: 820, stockQty: 40, image: "milk", category: "Dairy" },
      { name: "Coconut Oil 1L", price: 850, costPrice: 720, stockQty: 30, image: null, category: "Groceries" },
      { name: "Tea 200g", price: 320, costPrice: 260, stockQty: 80, image: null, category: "Beverages" },
      { name: "Dhal 500g", price: 180, costPrice: 145, stockQty: 120, image: null, category: "Groceries" },
      { name: "Flour 1kg", price: 220, costPrice: 175, stockQty: 60, image: null, category: "Groceries" },
      { name: "Salt 1kg", price: 85, costPrice: 60, stockQty: 200, image: null, category: "Groceries" },
      { name: "Butter 200g", price: 450, costPrice: 380, stockQty: 25, image: null, category: "Dairy" },
      { name: "Cheese 250g", price: 680, costPrice: 580, stockQty: 15, image: null, category: "Dairy" },
      { name: "Soap Bar", price: 95, costPrice: 72, stockQty: 150, image: null, category: "Household" },
      { name: "Detergent 1kg", price: 420, costPrice: 350, stockQty: 45, image: null, category: "Household" },
      { name: "Cooking Gas 12.5kg", price: 4500, costPrice: 4100, stockQty: 10, image: null, category: "Household" },
      { name: "Biscuits 200g", price: 180, costPrice: 140, stockQty: 90, image: null, category: "Snacks" },
      { name: "Noodles Pack", price: 75, costPrice: 55, stockQty: 200, image: null, category: "Snacks" },
    ];
    
    for (const p of seedProducts) {
      const product: Product = { ...p, id: this.productIdCounter++ };
      this.products.set(product.id, product);
    }
  }

  // Shops
  async getShops(): Promise<Shop[]> {
    return Array.from(this.shops.values());
  }

  async getShop(id: number): Promise<Shop | undefined> {
    return this.shops.get(id);
  }

  async createShop(shop: InsertShop): Promise<Shop> {
    const id = this.shopIdCounter++;
    const newShop: Shop = { ...shop, id };
    this.shops.set(id, newShop);
    return newShop;
  }

  // Agents
  async getAgents(): Promise<Agent[]> {
    return Array.from(this.agents.values());
  }

  async getAgent(id: number): Promise<Agent | undefined> {
    return this.agents.get(id);
  }

  async getAgentsByShop(shopId: number): Promise<Agent[]> {
    return Array.from(this.agents.values()).filter(a => a.shopId === shopId);
  }

  async createAgent(agent: InsertAgent): Promise<Agent> {
    const id = this.agentIdCounter++;
    const newAgent: Agent = { ...agent, id };
    this.agents.set(id, newAgent);
    return newAgent;
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async getProduct(id: number): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const id = this.productIdCounter++;
    const newProduct: Product = { 
      ...product, 
      id, 
      costPrice: product.costPrice ?? null,
      image: product.image ?? null,
      category: product.category ?? null 
    };
    this.products.set(id, newProduct);
    return newProduct;
  }

  async updateProduct(id: number, updates: Partial<InsertProduct>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;
    
    const updatedProduct: Product = {
      ...product,
      ...updates,
      id,
      costPrice: updates.costPrice !== undefined ? (updates.costPrice ?? null) : product.costPrice,
      image: updates.image !== undefined ? (updates.image ?? null) : product.image,
      category: updates.category !== undefined ? (updates.category ?? null) : product.category,
    };
    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  async deleteProduct(id: number): Promise<boolean> {
    return this.products.delete(id);
  }

  async updateProductStock(id: number, qty: number): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;
    product.stockQty = qty;
    this.products.set(id, product);
    return product;
  }

  async getCategories(): Promise<string[]> {
    const categories = new Set<string>();
    for (const product of this.products.values()) {
      if (product.category) {
        categories.add(product.category);
      }
    }
    return Array.from(categories).sort();
  }

  // Sales
  async getSales(limit: number = 50): Promise<SaleWithDetails[]> {
    const salesArray = Array.from(this.sales.values())
      .sort((a, b) => b.id - a.id)
      .slice(0, limit);
    
    const salesWithDetails: SaleWithDetails[] = [];
    for (const sale of salesArray) {
      const shop = await this.getShop(sale.shopId);
      const agent = await this.getAgent(sale.agentId);
      salesWithDetails.push({
        ...sale,
        shopName: shop?.name || "Unknown Shop",
        agentName: agent?.name || "Unknown Agent",
      });
    }
    return salesWithDetails;
  }

  async getSale(id: number): Promise<Sale | undefined> {
    return this.sales.get(id);
  }

  async createSale(sale: InsertSale): Promise<Sale> {
    const id = this.saleIdCounter++;
    const newSale: Sale = { 
      ...sale, 
      id,
      timestamp: sale.timestamp || new Date().toISOString()
    };
    this.sales.set(id, newSale);
    return newSale;
  }

  // Sale Items
  async createSaleItem(item: InsertSaleItem): Promise<SaleItem> {
    const id = this.saleItemIdCounter++;
    const newItem: SaleItem = { 
      ...item, 
      id,
      costPrice: item.costPrice ?? null,
      isFreeItem: item.isFreeItem ?? null
    };
    this.saleItems.set(id, newItem);
    return newItem;
  }

  async getSaleItems(saleId: number): Promise<SaleItem[]> {
    return Array.from(this.saleItems.values()).filter(item => item.saleId === saleId);
  }

  // Promotions
  async getPromotions(): Promise<PromotionWithProduct[]> {
    const promos: PromotionWithProduct[] = [];
    for (const promo of this.promotions.values()) {
      const product = await this.getProduct(promo.productId);
      promos.push({
        ...promo,
        productName: product?.name || "Unknown Product"
      });
    }
    return promos;
  }

  async getPromotion(id: number): Promise<Promotion | undefined> {
    return this.promotions.get(id);
  }

  async getPromotionByProduct(productId: number): Promise<Promotion | undefined> {
    for (const promo of this.promotions.values()) {
      if (promo.productId === productId && promo.isActive === 1) {
        return promo;
      }
    }
    return undefined;
  }

  async createPromotion(promotion: InsertPromotion): Promise<Promotion> {
    const id = this.promotionIdCounter++;
    const newPromotion: Promotion = { 
      ...promotion, 
      id,
      isActive: promotion.isActive ?? 1
    };
    this.promotions.set(id, newPromotion);
    return newPromotion;
  }

  async updatePromotion(id: number, updates: Partial<InsertPromotion>): Promise<Promotion | undefined> {
    const promo = this.promotions.get(id);
    if (!promo) return undefined;
    
    const updatedPromotion: Promotion = {
      ...promo,
      ...updates,
      id
    };
    this.promotions.set(id, updatedPromotion);
    return updatedPromotion;
  }

  async deletePromotion(id: number): Promise<boolean> {
    return this.promotions.delete(id);
  }
}

export const storage = new MemStorage();
