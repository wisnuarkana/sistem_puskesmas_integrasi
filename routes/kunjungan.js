
const express = require("express");
const router = express.Router();
const db = require("../config/database");

// 1. Menampilkan semua data kunjungan
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                k.*,
                p.nama_lengkap,
                po.nama_poli
            FROM kunjungan k
            JOIN pasien p ON k.id_pasien = p.id_pasien
            JOIN poli po ON k.id_poli = po.id_poli
            ORDER BY k.id_kunjungan DESC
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

// 2. Menampilkan kunjungan berdasarkan ID
router.get("/:id", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT
                k.*,
                p.nama_lengkap,
                po.nama_poli
            FROM kunjungan k
            JOIN pasien p ON k.id_pasien = p.id_pasien
            JOIN poli po ON k.id_poli = po.id_poli
            WHERE k.id_kunjungan = ?
        `, [req.params.id]);

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data kunjungan tidak ditemukan"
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

// 3. Menambahkan data kunjungan
router.post("/", async (req, res) => {
    try {
        const {
            id_pasien,
            id_poli,
            kode_kunjungan,
            tanggal_kunjungan,
            jam_daftar,
            jenis_kunjungan,
            status_kunjungan
        } = req.body;

        if (
            !id_pasien ||
            !id_poli ||
            !kode_kunjungan ||
            !tanggal_kunjungan ||
            !jenis_kunjungan
        ) {
            return res.status(400).json({
                status: "error",
                message: "Data wajib belum lengkap"
            });
        }

        if (!["Baru", "Lama"].includes(jenis_kunjungan)) {
            return res.status(400).json({
                status: "error",
                message: "Jenis kunjungan harus Baru atau Lama"
            });
        }

        const status = status_kunjungan || "Menunggu";

        if (!["Menunggu", "Diperiksa", "Selesai"].includes(status)) {
            return res.status(400).json({
                status: "error",
                message: "Status kunjungan tidak valid"
            });
        }

        const [result] = await db.query(
            `INSERT INTO kunjungan
            (id_pasien, id_poli, kode_kunjungan,
             tanggal_kunjungan, jam_daftar,
             jenis_kunjungan, status_kunjungan)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                id_pasien,
                id_poli,
                kode_kunjungan,
                tanggal_kunjungan,
                jam_daftar || null,
                jenis_kunjungan,
                status
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Data kunjungan berhasil ditambahkan",
            id_kunjungan: result.insertId
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 4. Mengubah data kunjungan
router.put("/:id", async (req, res) => {
    try {
        const {
            id_pasien,
            id_poli,
            kode_kunjungan,
            tanggal_kunjungan,
            jam_daftar,
            jenis_kunjungan,
            status_kunjungan
        } = req.body;

        if (
            !id_pasien ||
            !id_poli ||
            !kode_kunjungan ||
            !tanggal_kunjungan ||
            !jenis_kunjungan ||
            !status_kunjungan
        ) {
            return res.status(400).json({
                status: "error",
                message: "Data wajib belum lengkap"
            });
        }

        if (!["Baru", "Lama"].includes(jenis_kunjungan)) {
            return res.status(400).json({
                status: "error",
                message: "Jenis kunjungan tidak valid"
            });
        }

        if (!["Menunggu", "Diperiksa", "Selesai"].includes(status_kunjungan)) {
            return res.status(400).json({
                status: "error",
                message: "Status kunjungan tidak valid"
            });
        }

        const [result] = await db.query(
            `UPDATE kunjungan SET
                id_pasien = ?,
                id_poli = ?,
                kode_kunjungan = ?,
                tanggal_kunjungan = ?,
                jam_daftar = ?,
                jenis_kunjungan = ?,
                status_kunjungan = ?
             WHERE id_kunjungan = ?`,
            [
                id_pasien,
                id_poli,
                kode_kunjungan,
                tanggal_kunjungan,
                jam_daftar || null,
                jenis_kunjungan,
                status_kunjungan,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data kunjungan tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data kunjungan berhasil diperbarui"
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 5. Menghapus data kunjungan
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM kunjungan WHERE id_kunjungan = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data kunjungan tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data kunjungan berhasil dihapus"
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

module.exports = router;
