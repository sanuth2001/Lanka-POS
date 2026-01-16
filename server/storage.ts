import type { 
  Shop, InsertShop, 
  Agent, InsertAgent, 
  Product, InsertProduct, 
  Sale, InsertSale,
  SaleItem, InsertSaleItem,
  SaleWithDetails 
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
  updateProductStock(id: number, qty: number): Promise<Product | undefined>;
  
  // Sales
  getSales(limit?: number): Promise<SaleWithDetails[]>;
  getSale(id: number): Promise<Sale | undefined>;
  createSale(sale: InsertSale): Promise<Sale>;
  
  // Sale Items
  createSaleItem(item: InsertSaleItem): Promise<SaleItem>;
  getSaleItems(saleId: number): Promise<SaleItem[]>;
}

export class MemStorage implements IStorage {
  private shops: Map<number, Shop>;
  private agents: Map<number, Agent>;
  private products: Map<number, Product>;
  private sales: Map<number, Sale>;
  private saleItems: Map<number, SaleItem>;
  
  private shopIdCounter: number;
  private agentIdCounter: number;
  private productIdCounter: number;
  private saleIdCounter: number;
  private saleItemIdCounter: number;

  constructor() {
    this.shops = new Map();
    this.agents = new Map();
    this.products = new Map();
    this.sales = new Map();
    this.saleItems = new Map();
    
    this.shopIdCounter = 1;
    this.agentIdCounter = 1;
    this.productIdCounter = 1;
    this.saleIdCounter = 1;
    this.saleItemIdCounter = 1;
    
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
    
    // Seed products
    const product1: Product = { id: this.productIdCounter++, name: "Rice 5kg", price: 1200, stockQty: 50, image: "rice" };
    const product2: Product = { id: this.productIdCounter++, name: "Sugar 1kg", price: 250, stockQty: 100, image: "sugar" };
    const product3: Product = { id: this.productIdCounter++, name: "Milk Powder 400g", price: 950, stockQty: 40, image: "milk" };
    this.products.set(product1.id, product1);
    this.products.set(product2.id, product2);
    this.products.set(product3.id, product3);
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
    const newProduct: Product = { ...product, id, image: product.image ?? null };
    this.products.set(id, newProduct);
    return newProduct;
  }

  async updateProductStock(id: number, qty: number): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;
    product.stockQty = qty;
    this.products.set(id, product);
    return product;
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
    const newSale: Sale = { ...sale, id };
    this.sales.set(id, newSale);
    return newSale;
  }

  // Sale Items
  async createSaleItem(item: InsertSaleItem): Promise<SaleItem> {
    const id = this.saleItemIdCounter++;
    const newItem: SaleItem = { ...item, id };
    this.saleItems.set(id, newItem);
    return newItem;
  }

  async getSaleItems(saleId: number): Promise<SaleItem[]> {
    return Array.from(this.saleItems.values()).filter(item => item.saleId === saleId);
  }
}

export const storage = new MemStorage();
