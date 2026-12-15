const express = require("express");
const router = express.Router();
const db = require("../config/database");

// 1. Menampilkan semua pasien
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM pasien ORDER BY id_pasien DESC"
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

// 2. Menampilkan pasien berdasarkan ID
router.get("/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            "SELECT * FROM pasien WHERE id_pasien = ?",
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Pasien tidak ditemukan"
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

// 3. Menambahkan pasien
router.post("/", async (req, res) => {
    try {
        const {
            no_rm,
            nik,
            nama_lengkap,
            jenis_kelamin,
            tanggal_lahir,
            no_hp,
            alamat
        } = req.body;

        if (
            !no_rm ||
            !nik ||
            !nama_lengkap ||
            !jenis_kelamin ||
            !tanggal_lahir
        ) {
            return res.status(400).json({
                status: "error",
                message: "Data wajib belum lengkap"
            });
        }

        if (!["Laki-laki", "Perempuan"].includes(jenis_kelamin)) {
            return res.status(400).json({
                status: "error",
                message: "Jenis kelamin harus Laki-laki atau Perempuan"
            });
        }

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                status: "error",
                message: "NIK harus terdiri dari 16 angka"
            });
        }

        const [result] = await db.query(
            `INSERT INTO pasien
            (no_rm, nik, nama_lengkap, jenis_kelamin,
             tanggal_lahir, no_hp, alamat)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                no_rm,
                nik,
                nama_lengkap,
                jenis_kelamin,
                tanggal_lahir,
                no_hp || null,
                alamat || null
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Pasien berhasil ditambahkan",
            id_pasien: result.insertId
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 4. Mengubah data pasien
router.put("/:id", async (req, res) => {
    try {
        const {
            no_rm,
            nik,
            nama_lengkap,
            jenis_kelamin,
            tanggal_lahir,
            no_hp,
            alamat
        } = req.body;

        if (
            !no_rm ||
            !nik ||
            !nama_lengkap ||
            !jenis_kelamin ||
            !tanggal_lahir
        ) {
            return res.status(400).json({
                status: "error",
                message: "Data wajib belum lengkap"
            });
        }

        if (!["Laki-laki", "Perempuan"].includes(jenis_kelamin)) {
            return res.status(400).json({
                status: "error",
                message: "Jenis kelamin tidak valid"
            });
        }

        if (!/^\d{16}$/.test(nik)) {
            return res.status(400).json({
                status: "error",
                message: "NIK harus terdiri dari 16 angka"
            });
        }

        const [result] = await db.query(
            `UPDATE pasien SET
                no_rm = ?,
                nik = ?,
                nama_lengkap = ?,
                jenis_kelamin = ?,
                tanggal_lahir = ?,
                no_hp = ?,
                alamat = ?
             WHERE id_pasien = ?`,
            [
                no_rm,
                nik,
                nama_lengkap,
                jenis_kelamin,
                tanggal_lahir,
                no_hp || null,
                alamat || null,
                req.params.id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Pasien tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Data pasien berhasil diperbarui"
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// 5. Menghapus pasien
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM pasien WHERE id_pasien = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Pasien tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Pasien berhasil dihapus"
        });

    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

module.exports = router;