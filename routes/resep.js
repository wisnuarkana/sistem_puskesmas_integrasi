
const express = require("express");
const router = express.Router();
const db = require("../config/database");

// GET: Menampilkan semua resep
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                r.*,
                rm.diagnosis,
                k.kode_kunjungan,
                p.nama_lengkap
            FROM resep r
            JOIN rekam_medis rm
                ON r.id_rekam_medis = rm.id_rekam_medis
            JOIN kunjungan k
                ON rm.id_kunjungan = k.id_kunjungan
            JOIN pasien p
                ON k.id_pasien = p.id_pasien
            ORDER BY r.id_resep DESC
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

// GET: Menampilkan resep berdasarkan ID
router.get("/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM resep WHERE id_resep = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data resep tidak ditemukan"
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

// POST: Menambahkan resep
router.post("/", async (req, res) => {
    try {
        const {
            id_rekam_medis,
            tanggal_resep,
            status_resep
        } = req.body;

        if (!id_rekam_medis) {
            return res.status(400).json({
                status: "error",
                message: "id_rekam_medis wajib diisi"
            });
        }

        const status = status_resep || "Belum Diproses";

        if (!["Belum Diproses", "Diproses", "Selesai"].includes(status)) {
            return res.status(400).json({
                status: "error",
                message: "Status resep tidak valid"
            });
        }

        const [result] = await db.query(
            `INSERT INTO resep
            (id_rekam_medis, tanggal_resep, status_resep)
            VALUES (?, ?, ?)`,
            [
                id_rekam_medis,
                tanggal_resep || null,
                status
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Resep berhasil ditambahkan",
            id_resep: result.insertId
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// PUT: Mengubah resep
router.put("/:id", async (req, res) => {
    try {
        const {
            id_rekam_medis,
            tanggal_resep,
            status_resep
        } = req.body;

        if (!id_rekam_medis || !status_resep) {
            return res.status(400).json({
                status: "error",
                message: "id_rekam_medis dan status_resep wajib diisi"
            });
        }

        if (!["Belum Diproses", "Diproses", "Selesai"].includes(status_resep)) {
            return res.status(400).json({
                status: "error",
                message: "Status resep tidak valid"
            });
        }

        const [result] = await db.query(
            `UPDATE resep
            SET id_rekam_medis = ?,
                tanggal_resep = ?,
                status_resep = ?
            WHERE id_resep = ?`,
            [
                id_rekam_medis,
                tanggal_resep || null,
                status_resep,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data resep tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Resep berhasil diperbarui"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// DELETE: Menghapus resep
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM resep WHERE id_resep = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data resep tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Resep berhasil dihapus"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

module.exports = router;
