import { assertEquals } from "@std/assert";
import { app } from "./main.ts";

// 图书类型定义
interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  publishYear: number;
  category: string;
  available: boolean;
}

// 打印服务器地址
console.log(`服务器运行在: http://localhost:8000`);

// 辅助函数：创建测试请求
function createTestRequest(
  method: string,
  url: string,
  body?: Record<string, unknown>,
) {
  const request = new Request(`http://localhost:8000${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return request;
}

// 测试获取所有图书
Deno.test("GET /books - 获取所有图书", async () => {
  const req = createTestRequest("GET", "/books");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 200);
  assertEquals(json.success, true);
  assertEquals(typeof json.count, "number");
  assertEquals(Array.isArray(json.data), true);
  assertEquals(json.data.length >= 3, true); // 初始数据至少3本书
});

// 测试按类别过滤图书
Deno.test("GET /books?category=编程 - 按类别过滤图书", async () => {
  const req = createTestRequest("GET", "/books?category=编程");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 200);
  assertEquals(json.success, true);
  // 检查返回的图书都包含"编程"类别
  json.data.forEach((book: Book) => {
    assertEquals(book.category.includes("编程"), true);
  });
});

// 测试按可用性过滤图书
Deno.test("GET /books?available=true - 按可用性过滤图书", async () => {
  const req = createTestRequest("GET", "/books?available=true");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 200);
  assertEquals(json.success, true);
  // 检查返回的图书都是可用的
  json.data.forEach((book: Book) => {
    assertEquals(book.available, true);
  });
});

// 测试获取指定图书
Deno.test("GET /books/1 - 获取指定图书", async () => {
  const req = createTestRequest("GET", "/books/1");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 200);
  assertEquals(json.success, true);
  assertEquals(json.data.id, 1);
  assertEquals(typeof json.data.title, "string");
  assertEquals(typeof json.data.author, "string");
});

// 测试获取不存在的图书
Deno.test("GET /books/999 - 获取不存在的图书", async () => {
  const req = createTestRequest("GET", "/books/999");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 404);
  assertEquals(json.success, false);
  assertEquals(json.error, "图书不存在");
});

// 测试无效的图书ID
Deno.test("GET /books/abc - 无效的图书ID", async () => {
  const req = createTestRequest("GET", "/books/abc");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 400);
  assertEquals(json.success, false);
  assertEquals(json.error, "无效的图书ID");
});

// 测试搜索图书
Deno.test("GET /books/search?q=JavaScript - 搜索图书", async () => {
  const req = createTestRequest("GET", "/books/search?q=JavaScript");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 200);
  assertEquals(json.success, true);
  assertEquals(typeof json.count, "number");
  // 检查搜索结果包含关键词
  json.data.forEach((book: Book) => {
    const hasKeyword = book.title.toLowerCase().includes("javascript") ||
      book.author.toLowerCase().includes("javascript") ||
      book.category.toLowerCase().includes("javascript");
    assertEquals(hasKeyword, true);
  });
});

// 测试搜索图书 - 缺少关键词
Deno.test("GET /books/search - 缺少搜索关键词", async () => {
  const req = createTestRequest("GET", "/books/search");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 400);
  assertEquals(json.success, false);
  assertEquals(json.error, "请提供搜索关键词");
});

// 测试添加新图书
Deno.test("POST /books - 添加新图书", async () => {
  const newBook = {
    title: "测试图书",
    author: "测试作者",
    isbn: "978-0-000-00000-0",
    publishYear: 2023,
    category: "测试分类",
    available: true,
  };

  const req = createTestRequest("POST", "/books", newBook);
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 201);
  assertEquals(json.success, true);
  assertEquals(json.message, "图书添加成功");
  assertEquals(json.data.title, newBook.title);
  assertEquals(json.data.author, newBook.author);
  assertEquals(json.data.isbn, newBook.isbn);
  assertEquals(typeof json.data.id, "number");
});

// 测试添加图书 - 缺少必填字段
Deno.test("POST /books - 缺少必填字段", async () => {
  const incompleteBook = {
    title: "测试图书",
    // 缺少 author, isbn, publishYear, category
  };

  const req = createTestRequest("POST", "/books", incompleteBook);
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 400);
  assertEquals(json.success, false);
  assertEquals(json.error.includes("缺少必填字段"), true);
});

// 测试添加图书 - ISBN已存在
Deno.test("POST /books - ISBN已存在", async () => {
  const duplicateBook = {
    title: "重复图书",
    author: "测试作者",
    isbn: "978-7-115-54506-6", // 使用已存在的ISBN
    publishYear: 2023,
    category: "测试分类",
  };

  const req = createTestRequest("POST", "/books", duplicateBook);
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 400);
  assertEquals(json.success, false);
  assertEquals(json.error, "该ISBN已存在");
});

// 测试更新图书
Deno.test("PUT /books/1 - 更新图书信息", async () => {
  const updateData = {
    title: "更新后的标题",
    available: false,
  };

  const req = createTestRequest("PUT", "/books/1", updateData);
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 200);
  assertEquals(json.success, true);
  assertEquals(json.message, "图书更新成功");
  assertEquals(json.data.title, updateData.title);
  assertEquals(json.data.available, updateData.available);
});

// 测试更新不存在的图书
Deno.test("PUT /books/999 - 更新不存在的图书", async () => {
  const updateData = {
    title: "更新标题",
  };

  const req = createTestRequest("PUT", "/books/999", updateData);
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 404);
  assertEquals(json.success, false);
  assertEquals(json.error, "图书不存在");
});

// 测试删除图书
Deno.test("DELETE /books/3 - 删除图书", async () => {
  const req = createTestRequest("DELETE", "/books/3");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 200);
  assertEquals(json.success, true);
  assertEquals(json.message, "图书删除成功");
  assertEquals(json.data.id, 3);
});

// 测试删除不存在的图书
Deno.test("DELETE /books/999 - 删除不存在的图书", async () => {
  const req = createTestRequest("DELETE", "/books/999");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 404);
  assertEquals(json.success, false);
  assertEquals(json.error, "图书不存在");
});

// 测试统计信息
Deno.test("GET /stats - 获取统计信息", async () => {
  const req = createTestRequest("GET", "/stats");
  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 200);
  assertEquals(json.success, true);
  assertEquals(typeof json.data.totalBooks, "number");
  assertEquals(typeof json.data.availableBooks, "number");
  assertEquals(typeof json.data.borrowedBooks, "number");
  assertEquals(Array.isArray(json.data.categories), true);
  assertEquals(typeof json.data.categoriesCount, "number");
});

// 测试无效JSON请求
Deno.test("POST /books - 无效JSON格式", async () => {
  const req = new Request("http://localhost:8000/books", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: "invalid json",
  });

  const res = await app.fetch(req);
  const json = await res.json();

  assertEquals(res.status, 400);
  assertEquals(json.success, false);
  assertEquals(json.error, "请求数据格式错误");
});
