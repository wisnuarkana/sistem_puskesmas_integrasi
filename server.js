require("dotenv").config();

const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const db = require("./config/database");

const app = express();
const poliRoutes = require("./routes/poli");
const pasienRoutes = require("./routes/pasien");
const kunjunganRoutes = require("./routes/kunjungan");
const rekamMedisRoutes = require("./routes/rekam_medis");
const antreanRoutes = require("./routes/antrean");
const resepRoutes = require("./routes/resep");
const detailResepRoutes = require("./routes/detail_resep");
const dokterRoutes = require("./routes/dokter");
const usersRoutes = require("./routes/user");

app.use(cors());
app.use(express.json());

// Route API Backend
app.use("/api/pasien", pasienRoutes);
app.use("/api/poli", poliRoutes);
app.use("/api/kunjungan", kunjunganRoutes);
app.use("/api/rekam-medis", rekamMedisRoutes);
app.use("/api/antrean", antreanRoutes);
app.use("/api/resep", resepRoutes);
app.use("/api/detail-resep", detailResepRoutes);
app.use("/api/dokter", dokterRoutes);
app.use("/api/users", usersRoutes);

// Health check API
app.get("/api", (req, res) => {
    res.json({
        message: "Backend Sistem Puskesmas Berjalan"
    });
});

// Tes koneksi database
app.get("/api/test-db", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT DATABASE() AS database_aktif"
        );

        res.json({
            status: "success",
            message: "Koneksi database berhasil",
            database: rows[0].database_aktif
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// Handler 404 khusus untuk endpoint /api yang tidak terdaftar
app.use("/api", (req, res) => {
    res.status(404).json({
        status: "error",
        message: "Endpoint API tidak ditemukan"
    });
});

// Menyajikan hasil build frontend React/Vite dari folder dist
const distPath = path.join(__dirname, "dist");
app.use(express.static(distPath));

// Fallback SPA: kembalikan dist/index.html untuk semua request non-API
app.get("/{*splat}", (req, res) => {
    const indexPath = path.join(distPath, "index.html");
    if (!fs.existsSync(indexPath)) {
        return res.status(404).send("Frontend build tidak ditemukan. Jalankan `npm run build` terlebih dahulu.");
    }
    res.sendFile(indexPath);
});

// Menjalankan server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server berjalan di port ${PORT}`);
});
