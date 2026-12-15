
const express = require("express");
const router = express.Router();
const db = require("../config/database");

// GET: Menampilkan semua detail resep
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                dr.*,
                r.status_resep,
                r.tanggal_resep
            FROM detail_resep dr
            JOIN resep r ON dr.id_resep = r.id_resep
            ORDER BY dr.id_detail_resep DESC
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

// GET: Menampilkan detail resep berdasarkan ID
router.get("/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM detail_resep WHERE id_detail_resep = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Detail resep tidak ditemukan"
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

// GET: Menampilkan detail berdasarkan ID resep
router.get("/resep/:id_resep", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM detail_resep WHERE id_resep = ?",
            [req.params.id_resep]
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

// POST: Menambahkan detail resep
router.post("/", async (req, res) => {
    try {
        const {
            id_resep,
            kode_obat_farmasi,
            nama_obat_snapshot,
            jumlah,
            aturan_pakai,
            harga_satuan
        } = req.body;

        if (
            !id_resep ||
            !kode_obat_farmasi ||
            !Number.isInteger(Number(jumlah)) ||
            Number(jumlah) <= 0 ||
            harga_satuan === undefined ||
            !Number.isFinite(Number(harga_satuan)) ||
            Number(harga_satuan) < 0
        ) {
            return res.status(400).json({
                status: "error",
                message: "ID resep, kode obat, jumlah positif, dan harga satuan yang valid wajib diisi"
            });
        }

        const subtotal = Number(jumlah) * Number(harga_satuan);

        const [result] = await db.query(
            `INSERT INTO detail_resep
            (
                id_resep,
                kode_obat_farmasi,
                nama_obat_snapshot,
                jumlah,
                aturan_pakai,
                harga_satuan,
                subtotal
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                id_resep,
                kode_obat_farmasi,
                nama_obat_snapshot || null,
                Number(jumlah),
                aturan_pakai || null,
                Number(harga_satuan),
                subtotal
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Detail resep berhasil ditambahkan",
            id_detail_resep: result.insertId,
            subtotal: subtotal
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// PUT: Mengubah detail resep
router.put("/:id", async (req, res) => {
    try {
        const {
            id_resep,
            kode_obat_farmasi,
            nama_obat_snapshot,
            jumlah,
            aturan_pakai,
            harga_satuan
        } = req.body;

        if (
            !id_resep ||
            !kode_obat_farmasi ||
            !Number.isInteger(Number(jumlah)) ||
            Number(jumlah) <= 0 ||
            harga_satuan === undefined ||
            !Number.isFinite(Number(harga_satuan)) ||
            Number(harga_satuan) < 0
        ) {
            return res.status(400).json({
                status: "error",
                message: "Data resep tidak lengkap atau tidak valid"
            });
        }

        const subtotal = Number(jumlah) * Number(harga_satuan);

        const [result] = await db.query(
            `UPDATE detail_resep
            SET id_resep = ?,
                kode_obat_farmasi = ?,
                nama_obat_snapshot = ?,
                jumlah = ?,
                aturan_pakai = ?,
                harga_satuan = ?,
                subtotal = ?
            WHERE id_detail_resep = ?`,
            [
                id_resep,
                kode_obat_farmasi,
                nama_obat_snapshot || null,
                Number(jumlah),
                aturan_pakai || null,
                Number(harga_satuan),
                subtotal,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Detail resep tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Detail resep berhasil diperbarui",
            subtotal: subtotal
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// DELETE: Menghapus detail resep
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM detail_resep WHERE id_detail_resep = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Detail resep tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Detail resep berhasil dihapus"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

module.exports = router;
