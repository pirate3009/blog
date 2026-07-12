const express = require("express")
const router = express.Router()
const protect = require("../middleware/authMiddleware")

const{
    createPost,
    getPosts,
    getPostsById,
    updatePost,
    deletePost
} = require("../controllers/postControllers")

router.post("/" , protect, createPost)
router.get("/" , getPosts)
router.get("/:id" , getPostsById)
router.put("/:id" , protect, updatePost)
router.delete("/:id" , protect ,  deletePost)

module.exports = router