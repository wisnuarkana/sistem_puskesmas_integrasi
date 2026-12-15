
const express = require("express");
const router = express.Router();
const db = require("../config/database");

// 1. Menampilkan semua data rekam medis
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM rekam_medis ORDER BY id_rekam_medis DESC"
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

// 2. Menampilkan rekam medis berdasarkan ID
router.get("/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM rekam_medis WHERE id_rekam_medis = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data rekam medis tidak ditemukan"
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

// 3. Menambahkan data rekam medis
router.post("/", async (req, res) => {
    try {
        const {
            id_kunjungan,
            id_dokter,
            id_user,
            diagnosis,
            keluhan_anamnesis,
            tindakan,
            edukasi_medis,
            tanggal_pemeriksaan
        } = req.body;

        if (!id_kunjungan || !id_dokter) {
            return res.status(400).json({
                status: "error",
                message: "ID kunjungan dan ID dokter wajib diisi"
            });
        }

        const [result] = await db.query(
            `INSERT INTO rekam_medis
            (
                id_kunjungan,
                id_dokter,
                id_user,
                diagnosis,
                keluhan_anamnesis,
                tindakan,
                edukasi_medis,
                tanggal_pemeriksaan
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id_kunjungan,
                id_dokter,
                id_user || null,
                diagnosis || null,
                keluhan_anamnesis || null,
                tindakan || null,
                edukasi_medis || null,
                tanggal_pemeriksaan || null
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Rekam medis berhasil ditambahkan",
            id_rekam_medis: result.insertId
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 4. Mengubah data rekam medis
router.put("/:id", async (req, res) => {
    try {
        const {
            id_kunjungan,
            id_dokter,
            id_user,
            diagnosis,
            keluhan_anamnesis,
            tindakan,
            edukasi_medis,
            tanggal_pemeriksaan
        } = req.body;

        if (!id_kunjungan || !id_dokter) {
            return res.status(400).json({
                status: "error",
                message: "ID kunjungan dan ID dokter wajib diisi"
            });
        }

        const [result] = await db.query(
            `UPDATE rekam_medis SET
                id_kunjungan = ?,
                id_dokter = ?,
                id_user = ?,
                diagnosis = ?,
                keluhan_anamnesis = ?,
                tindakan = ?,
                edukasi_medis = ?,
                tanggal_pemeriksaan = ?
             WHERE id_rekam_medis = ?`,
            [
                id_kunjungan,
                id_dokter,
                id_user || null,
                diagnosis || null,
                keluhan_anamnesis || null,
                tindakan || null,
                edukasi_medis || null,
                tanggal_pemeriksaan || null,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data rekam medis tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data rekam medis berhasil diperbarui"
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 5. Menghapus data rekam medis
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM rekam_medis WHERE id_rekam_medis = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Data rekam medis tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data rekam medis berhasil dihapus"
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

module.exports = router;
