require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 4000;

const ADMIN_USER = process.env.ADMIN_USER || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "bendito123";
const JWT_SECRET = process.env.JWT_SECRET || "troque-esta-senha-secreta";

// caminho do arquivo JSON
const perfumesFilePath = path.join(__dirname, "perfumes.json");

app.use(cors());
app.use(express.json());

// ===== Funções auxiliares JSON =====
function readPerfumes() {
  if (!fs.existsSync(perfumesFilePath)) {
    return [];
  }

  const data = fs.readFileSync(perfumesFilePath, "utf-8");
  try {
    return JSON.parse(data);
  } catch (error) {
    console.error("Erro ao fazer parse do JSON:", error);
    return [];
  }
}

function writePerfumes(perfumes) {
  fs.writeFileSync(
    perfumesFilePath,
    JSON.stringify(perfumes, null, 2),
    "utf-8"
  );
}

// ===== Middleware de autenticação =====
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: "Token não fornecido." });
  }

  const [, token] = authHeader.split(" ");

  if (!token) {
    return res.status(401).json({ error: "Token inválido." });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // se precisar no futuro
    next();
  } catch (error) {
    return res.status(401).json({ error: "Token inválido ou expirado." });
  }
}

// ===== Rota de login =====
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (username !== ADMIN_USER || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Credenciais inválidas." });
  }

  const token = jwt.sign(
    { username: ADMIN_USER, role: "admin" },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  return res.json({ token });
});

// ===== Rotas públicas =====
app.get("/perfumes", (req, res) => {
  const perfumes = readPerfumes();
  res.json(perfumes);
});

// ===== Rotas protegidas (admin) =====
app.post("/perfumes", authenticate, (req, res) => {
  const newPerfume = req.body;

  if (!newPerfume.name || !newPerfume.brand || !newPerfume.size) {
    return res
      .status(400)
      .json({ error: "Campos obrigatórios: name, brand, size." });
  }

  const perfumes = readPerfumes();
  const maxId = perfumes.length > 0 ? Math.max(...perfumes.map((p) => p.id)) : 0;

  const perfumeWithId = {
    id: maxId + 1,
    ...newPerfume,
  };

  perfumes.push(perfumeWithId);
  writePerfumes(perfumes);

  return res.status(201).json(perfumeWithId);
});

app.put("/perfumes/:id", authenticate, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const updatedData = req.body;
  const perfumes = readPerfumes();
  const index = perfumes.findIndex((p) => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "Perfume não encontrado." });
  }

  perfumes[index] = { ...perfumes[index], ...updatedData };
  writePerfumes(perfumes);
  return res.json(perfumes[index]);
});

app.delete("/perfumes/:id", authenticate, (req, res) => {
  const id = parseInt(req.params.id, 10);
  let perfumes = readPerfumes();
  const exists = perfumes.some((p) => p.id === id);

  if (!exists) {
    return res.status(404).json({ error: "Perfume não encontrado." });
  }

  perfumes = perfumes.filter((p) => p.id !== id);
  writePerfumes(perfumes);
  return res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`API Bendito Perfume rodando na porta ${PORT}`);
});
