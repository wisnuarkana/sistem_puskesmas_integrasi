
const express = require("express");
const router = express.Router();
const db = require("../config/database");

// GET: Menampilkan semua dokter
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                d.*,
                p.nama_poli
            FROM dokter d
            LEFT JOIN poli p ON d.id_poli = p.id_poli
            ORDER BY d.id_dokter DESC
        `);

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

// GET: Menampilkan dokter berdasarkan ID
router.get("/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM dokter WHERE id_dokter = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data dokter tidak ditemukan"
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

// POST: Menambahkan dokter
router.post("/", async (req, res) => {
    try {
        const {
            nama_dokter,
            spesialisasi,
            id_poli
        } = req.body;

        if (!nama_dokter || !nama_dokter.trim()) {
            return res.status(400).json({
                status: "error",
                message: "Nama dokter wajib diisi"
            });
        }

        const [result] = await db.query(
            `INSERT INTO dokter
            (nama_dokter, spesialisasi, id_poli)
            VALUES (?, ?, ?)`,
            [
                nama_dokter.trim(),
                spesialisasi || null,
                id_poli || null
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Data dokter berhasil ditambahkan",
            id_dokter: result.insertId
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// PUT: Mengubah data dokter
router.put("/:id", async (req, res) => {
    try {
        const {
            nama_dokter,
            spesialisasi,
            id_poli
        } = req.body;

        if (!nama_dokter || !nama_dokter.trim()) {
            return res.status(400).json({
                status: "error",
                message: "Nama dokter wajib diisi"
            });
        }

        const [result] = await db.query(
            `UPDATE dokter
            SET nama_dokter = ?,
                spesialisasi = ?,
                id_poli = ?
            WHERE id_dokter = ?`,
            [
                nama_dokter.trim(),
                spesialisasi || null,
                id_poli || null,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data dokter tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data dokter berhasil diperbarui"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// DELETE: Menghapus dokter
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM dokter WHERE id_dokter = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data dokter tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data dokter berhasil dihapus"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

module.exports = router;
