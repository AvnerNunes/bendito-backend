const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 4000;

// caminho do arquivo JSON
const perfumesFilePath = path.join(__dirname, "perfumes.json");

app.use(cors());
app.use(express.json());

// Função auxiliar para ler o JSON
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

// Função auxiliar para escrever no JSON
function writePerfumes(perfumes) {
  fs.writeFileSync(
    perfumesFilePath,
    JSON.stringify(perfumes, null, 2),
    "utf-8"
  );
}

// GET - listar perfumes
app.get("/perfumes", (req, res) => {
  const perfumes = readPerfumes();
  res.json(perfumes);
});

// POST - adicionar novo perfume
app.post("/perfumes", (req, res) => {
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

// PUT - editar perfume
app.put("/perfumes/:id", (req, res) => {
  const id = parseInt(req.params.id);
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

// DELETE - excluir perfume
app.delete("/perfumes/:id", (req, res) => {
  const id = parseInt(req.params.id);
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
  console.log(`API Bendito Perfume rodando em http://localhost:${PORT}`);
});
