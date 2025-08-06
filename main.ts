import { Hono } from "hono";

// 图书数据接口
interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  publishYear: number;
  category: string;
  available: boolean;
}

// 全局存储
const books: Book[] = [
  {
    id: 1,
    title: "JavaScript高级程序设计",
    author: "Matt Frisbie",
    isbn: "978-7-115-54506-6",
    publishYear: 2020,
    category: "编程",
    available: true,
  },
  {
    id: 2,
    title: "深入理解计算机系统",
    author: "Randal E. Bryant",
    isbn: "978-7-111-54493-7",
    publishYear: 2016,
    category: "计算机科学",
    available: true,
  },
  {
    id: 3,
    title: "设计模式",
    author: "Gang of Four",
    isbn: "978-7-111-21116-6",
    publishYear: 2007,
    category: "软件工程",
    available: false,
  },
];

let nextId = 4; // 下一个ID

export const app = new Hono();

// 中间件：记录请求日志
app.use("*", async (c, next) => {
  console.log(`${c.req.method} ${c.req.url}`);
  await next();
});

// 获取所有图书
app.get("/books", (c) => {
  const category = c.req.query("category");
  const available = c.req.query("available");

  let filteredBooks = books;

  // 按类别过滤
  if (category) {
    filteredBooks = filteredBooks.filter((book) =>
      book.category.toLowerCase().includes(category.toLowerCase())
    );
  }

  // 按可用性过滤
  if (available !== undefined) {
    const isAvailable = available === "true";
    filteredBooks = filteredBooks.filter((book) =>
      book.available === isAvailable
    );
  }

  return c.json({
    success: true,
    count: filteredBooks.length,
    data: filteredBooks,
  });
});

// 搜索图书 - 必须在 /books/:id 之前定义
app.get("/books/search", (c) => {
  const query = c.req.query("q");
  console.log(`搜索关键词: ${query}`);
  if (!query) {
    return c.json({
      success: false,
      error: "请提供搜索关键词",
    }, 400);
  }

  const searchResults = books.filter((book) =>
    book.title.toLowerCase().includes(query.toLowerCase()) ||
    book.author.toLowerCase().includes(query.toLowerCase()) ||
    book.isbn.includes(query) ||
    book.category.toLowerCase().includes(query.toLowerCase())
  );

  return c.json({
    success: true,
    count: searchResults.length,
    data: searchResults,
  });
});

// 获取指定ID的图书
app.get("/books/:id", (c) => {
  const id = parseInt(c.req.param("id"));

  if (isNaN(id)) {
    return c.json({
      success: false,
      error: "无效的图书ID",
    }, 400);
  }

  const book = books.find((b) => b.id === id);

  if (!book) {
    return c.json({
      success: false,
      error: "图书不存在",
    }, 404);
  }

  return c.json({
    success: true,
    data: book,
  });
});

// 添加新图书
app.post("/books", async (c) => {
  try {
    const body = await c.req.json();

    // 验证必填字段
    const requiredFields = [
      "title",
      "author",
      "isbn",
      "publishYear",
      "category",
    ];
    const missingFields = requiredFields.filter((field) => !body[field]);

    if (missingFields.length > 0) {
      return c.json({
        success: false,
        error: `缺少必填字段: ${missingFields.join(", ")}`,
      }, 400);
    }

    // 检查ISBN是否已存在
    const existingBook = books.find((book) => book.isbn === body.isbn);
    if (existingBook) {
      return c.json({
        success: false,
        error: "该ISBN已存在",
      }, 400);
    }

    // 创建新图书
    const newBook: Book = {
      id: nextId++,
      title: body.title,
      author: body.author,
      isbn: body.isbn,
      publishYear: parseInt(body.publishYear),
      category: body.category,
      available: body.available !== undefined ? body.available : true,
    };

    books.push(newBook);

    return c.json({
      success: true,
      message: "图书添加成功",
      data: newBook,
    }, 201);
  } catch (_error) {
    return c.json({
      success: false,
      error: "请求数据格式错误",
    }, 400);
  }
});

// 更新图书信息
app.put("/books/:id", async (c) => {
  const id = parseInt(c.req.param("id"));

  if (isNaN(id)) {
    return c.json({
      success: false,
      error: "无效的图书ID",
    }, 400);
  }

  const bookIndex = books.findIndex((b) => b.id === id);

  if (bookIndex === -1) {
    return c.json({
      success: false,
      error: "图书不存在",
    }, 404);
  }

  try {
    const body = await c.req.json();
    const currentBook = books[bookIndex];

    // 如果更新ISBN，检查是否与其他图书冲突
    if (body.isbn && body.isbn !== currentBook.isbn) {
      const existingBook = books.find((book) => book.isbn === body.isbn);
      if (existingBook) {
        return c.json({
          success: false,
          error: "该ISBN已被其他图书使用",
        }, 400);
      }
    }

    // 更新图书信息
    const updatedBook: Book = {
      ...currentBook,
      title: body.title || currentBook.title,
      author: body.author || currentBook.author,
      isbn: body.isbn || currentBook.isbn,
      publishYear: body.publishYear
        ? parseInt(body.publishYear)
        : currentBook.publishYear,
      category: body.category || currentBook.category,
      available: body.available !== undefined
        ? body.available
        : currentBook.available,
    };

    books[bookIndex] = updatedBook;

    return c.json({
      success: true,
      message: "图书更新成功",
      data: updatedBook,
    });
  } catch (_error) {
    return c.json({
      success: false,
      error: "请求数据格式错误",
    }, 400);
  }
});

// 删除图书
app.delete("/books/:id", (c) => {
  const id = parseInt(c.req.param("id"));

  if (isNaN(id)) {
    return c.json({
      success: false,
      error: "无效的图书ID",
    }, 400);
  }

  const bookIndex = books.findIndex((b) => b.id === id);

  if (bookIndex === -1) {
    return c.json({
      success: false,
      error: "图书不存在",
    }, 404);
  }

  const deletedBook = books.splice(bookIndex, 1)[0];

  return c.json({
    success: true,
    message: "图书删除成功",
    data: deletedBook,
  });
});

// 统计信息
app.get("/stats", (c) => {
  const totalBooks = books.length;
  const availableBooks = books.filter((book) => book.available).length;
  const categories = [...new Set(books.map((book) => book.category))];

  return c.json({
    success: true,
    data: {
      totalBooks,
      availableBooks,
      borrowedBooks: totalBooks - availableBooks,
      categories,
      categoriesCount: categories.length,
    },
  });
});

// 启动服务器

console.log(`图书管理系统启动中...`);
console.log(`API文档:`);
console.log(`  GET    /books         - 获取所有图书`);
console.log(`  GET    /books/:id     - 获取指定图书`);
console.log(`  GET    /books/search  - 搜索图书`);
console.log(`  POST   /books         - 添加新图书`);
console.log(`  PUT    /books/:id     - 更新图书`);
console.log(`  DELETE /books/:id     - 删除图书`);
console.log(`  GET    /stats         - 查看统计信息`);

Deno.serve(app.fetch);
