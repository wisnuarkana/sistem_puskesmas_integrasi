const express = require("express");
const router = express.Router();
const db = require("../config/database");

// GET: Menampilkan semua data antrean
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                a.*,
                k.kode_kunjungan,
                p.nama_lengkap
            FROM antrean a
            JOIN kunjungan k ON a.id_kunjungan = k.id_kunjungan
            JOIN pasien p ON k.id_pasien = p.id_pasien
            ORDER BY a.id_antrean DESC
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

// GET: Menampilkan antrean berdasarkan ID
router.get("/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM antrean WHERE id_antrean = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data antrean tidak ditemukan"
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

// POST: Menambahkan antrean
router.post("/", async (req, res) => {
    try {
        const {
            id_kunjungan,
            nomor_antrean,
            status_antrean,
            waktu_panggil
        } = req.body;

        if (!id_kunjungan || !nomor_antrean) {
            return res.status(400).json({
                status: "error",
                message: "id_kunjungan dan nomor_antrean wajib diisi"
            });
        }

        const status = status_antrean || "Menunggu";

        if (!["Menunggu", "Dipanggil", "Selesai"].includes(status)) {
            return res.status(400).json({
                status: "error",
                message: "Status antrean tidak valid"
            });
        }

        const [result] = await db.query(
            `INSERT INTO antrean
            (id_kunjungan, nomor_antrean, status_antrean, waktu_panggil)
            VALUES (?, ?, ?, ?)`,
            [
                id_kunjungan,
                nomor_antrean,
                status,
                waktu_panggil || null
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Data antrean berhasil ditambahkan",
            id_antrean: result.insertId
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// PUT: Mengubah data antrean
router.put("/:id", async (req, res) => {
    try {
        const {
            id_kunjungan,
            nomor_antrean,
            status_antrean,
            waktu_panggil
        } = req.body;

        if (!id_kunjungan || !nomor_antrean || !status_antrean) {
            return res.status(400).json({
                status: "error",
                message: "id_kunjungan, nomor_antrean, dan status_antrean wajib diisi"
            });
        }

        if (!["Menunggu", "Dipanggil", "Selesai"].includes(status_antrean)) {
            return res.status(400).json({
                status: "error",
                message: "Status antrean tidak valid"
            });
        }

        const [result] = await db.query(
            `UPDATE antrean
            SET id_kunjungan = ?,
                nomor_antrean = ?,
                status_antrean = ?,
                waktu_panggil = ?
            WHERE id_antrean = ?`,
            [
                id_kunjungan,
                nomor_antrean,
                status_antrean,
                waktu_panggil || null,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data antrean tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data antrean berhasil diperbarui"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// DELETE: Menghapus data antrean
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM antrean WHERE id_antrean = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data antrean tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data antrean berhasil dihapus"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

module.exports = router;