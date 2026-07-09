const http = require("http");
const fs = require("fs");
const path = require("path");
const Busboy = require("busboy");
const PORT = 3000;
const mimeTypes = {
  ".txt": "text/plain",
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
};


const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/") {
    const filePath = path.join(__dirname, "public", "index.html");
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500);
        return res.end("Server Error");
      }
      res.setHeader("Content-Type", "text/html");
      res.end(data);
    });
    return;
  }

  if (req.method === "POST" && req.url === "/upload") {
    const busboy = Busboy({
      headers: req.headers,
    });
    busboy.on("file", (fieldname, file, info) => {
      const saveTo = path.join(__dirname, "storage", info.filename);
      const writeStream = fs.createWriteStream(saveTo);

      file.pipe(writeStream);
      writeStream.on("finish", () => {
        console.log("Saved");
      });
    });
    busboy.on("finish", () => {
      res.end("File Uploaded Successfully");
    });
    req.pipe(busboy);
    return;
  }

  if (req.method === "GET" && req.url === "/files") {
    const storagePath = path.join(__dirname, "storage");

    fs.readdir(storagePath, (err, files) => {
      if (err) {
        res.writeHead(500, {
          "Content-Type": "application/json",
        });

        return res.end(
          JSON.stringify({
            message: "Unable to read files",
          }),
        );
      }

      res.writeHead(200, {
        "Content-Type": "application/json",
      });
      res.end(JSON.stringify(files));
    });
    return;
  }

  if (req.method === "GET" && req.url.startsWith("/view?file=")) {
    const fileName = decodeURIComponent(req.url.split("=")[1]);
    const filePath = path.join(__dirname, "storage", fileName);
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404);
        return res.end("File Not Found");
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = mimeTypes[ext] || "application/octet-stream";
      res.writeHead(200, {
        "Content-Type": contentType,
      });
      res.end(data);
    });
    return;
  }

  if (req.method === "GET" && req.url.startsWith("/download?file=")) {
    const fileName = decodeURIComponent(req.url.split("=")[1]);
    const filePath = path.join(__dirname, "storage", fileName);

    fs.access(filePath, fs.constants.F_OK, (err) => {
      if (err) {
        res.writeHead(404);
        return res.end("File Not Found");
      }

      res.writeHead(200, {
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Type": "application/octet-stream",
      });
      fs.createReadStream(filePath).pipe(res);
    });
    return;
  }

  if (req.method === "DELETE" && req.url.startsWith("/delete?file=")) {
  const fileName = decodeURIComponent(req.url.split("=")[1]);
  const filePath = path.join(__dirname, "storage", fileName);

  fs.unlink(filePath, (err) => {
    if (err) {
      res.writeHead(404, {
        "Content-Type": "application/json",
      });
      return res.end(
        JSON.stringify({
          message: "File Not Found",
        }),
      );
    }

    res.writeHead(200, {
      "Content-Type": "application/json",
    });
    res.end(
      JSON.stringify({
        message: "File Deleted Successfully",
      }),
    );
  });
  return;
}
  res.writeHead(404);
  res.end("Page Not Found");
});

server.listen(PORT, () => {
  console.log(`Server Running at ${PORT}`);
});