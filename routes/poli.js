
const express = require("express");
const router = express.Router();
const db = require("../config/database");

// 1. Menampilkan semua data poli
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM poli ORDER BY id_poli DESC"
        );

        res.json({
            status: "success",
            data: rows
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 2. Menampilkan poli berdasarkan ID
router.get("/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM poli WHERE id_poli = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Poli tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            data: rows[0]
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 3. Menambahkan data poli
router.post("/", async (req, res) => {
    try {
        const { nama_poli, deskripsi } = req.body;

        if (!nama_poli || !nama_poli.trim()) {
            return res.status(400).json({
                status: "error",
                message: "Nama poli wajib diisi"
            });
        }

        const [result] = await db.query(
            "INSERT INTO poli (nama_poli, deskripsi) VALUES (?, ?)",
            [nama_poli.trim(), deskripsi || null]
        );

        res.status(201).json({
            status: "success",
            message: "Data poli berhasil ditambahkan",
            id_poli: result.insertId
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 4. Mengubah data poli
router.put("/:id", async (req, res) => {
    try {
        const { nama_poli, deskripsi } = req.body;

        if (!nama_poli || !nama_poli.trim()) {
            return res.status(400).json({
                status: "error",
                message: "Nama poli wajib diisi"
            });
        }

        const [result] = await db.query(
            `UPDATE poli
             SET nama_poli = ?, deskripsi = ?
             WHERE id_poli = ?`,
            [
                nama_poli.trim(),
                deskripsi || null,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Poli tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data poli berhasil diperbarui"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 5. Menghapus data poli
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM poli WHERE id_poli = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Poli tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data poli berhasil dihapus"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

module.exports = router;
