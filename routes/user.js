
const express = require("express");
const router = express.Router();
const db = require("../config/database");
const bcrypt = require("bcrypt");

// GET: Menampilkan semua pengguna
router.get("/", async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT id_user, nama_user, username, role
            FROM users
            ORDER BY id_user DESC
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

// GET: Menampilkan pengguna berdasarkan ID
router.get("/:id", async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id_user, nama_user, username, role
             FROM users
             WHERE id_user = ?`,
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Pengguna tidak ditemukan"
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

// POST: Menambahkan pengguna
router.post("/", async (req, res) => {
    try {
        const { nama_user, username, password, role } = req.body;

        if (!nama_user || !username || !password || !role) {
            return res.status(400).json({
                status: "error",
                message: "Semua data wajib diisi"
            });
        }

        if (!["Admin", "Petugas", "Dokter"].includes(role)) {
            return res.status(400).json({
                status: "error",
                message: "Role tidak valid"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                status: "error",
                message: "Password minimal 8 karakter"
            });
        }

        const [existing] = await db.query(
            "SELECT id_user FROM users WHERE username = ?",
            [username]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                status: "error",
                message: "Username sudah digunakan"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            `INSERT INTO users
            (nama_user, username, password, role)
            VALUES (?, ?, ?, ?)`,
            [nama_user, username, hashedPassword, role]
        );

        res.status(201).json({
            status: "success",
            message: "Pengguna berhasil ditambahkan",
            id_user: result.insertId
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// PUT: Mengubah data pengguna
router.put("/:id", async (req, res) => {
    try {
        const { nama_user, username, password, role } = req.body;

        if (!nama_user || !username || !role) {
            return res.status(400).json({
                status: "error",
                message: "Nama, username, dan role wajib diisi"
            });
        }

        if (!["Admin", "Petugas", "Dokter"].includes(role)) {
            return res.status(400).json({
                status: "error",
                message: "Role tidak valid"
            });
        }

        const [existing] = await db.query(
            "SELECT id_user FROM users WHERE id_user = ?",
            [req.params.id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                status: "error",
                message: "Pengguna tidak ditemukan"
            });
        }

        const [sameUsername] = await db.query(
            `SELECT id_user FROM users
             WHERE username = ? AND id_user != ?`,
            [username, req.params.id]
        );

        if (sameUsername.length > 0) {
            return res.status(409).json({
                status: "error",
                message: "Username sudah digunakan"
            });
        }

        let query;
        let values;

        if (password) {
            if (password.length < 8) {
                return res.status(400).json({
                    status: "error",
                    message: "Password minimal 8 karakter"
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            query = `UPDATE users
                     SET nama_user = ?, username = ?,
                         password = ?, role = ?
                     WHERE id_user = ?`;

            values = [
                nama_user,
                username,
                hashedPassword,
                role,
                req.params.id
            ];
        } else {
            query = `UPDATE users
                     SET nama_user = ?, username = ?, role = ?
                     WHERE id_user = ?`;

            values = [
                nama_user,
                username,
                role,
                req.params.id
            ];
        }

        await db.query(query, values);

        res.json({
            status: "success",
            message: "Data pengguna berhasil diperbarui"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

// DELETE: Menghapus pengguna
router.delete("/:id", async (req, res) => {
    try {
        const [result] = await db.query(
            "DELETE FROM users WHERE id_user = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                status: "error",
                message: "Pengguna tidak ditemukan"
            });
        }

        res.json({
            status: "success",
            message: "Pengguna berhasil dihapus"
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: error.message
        });
    }
});

module.exports = router;
