const Post = require("../models/Post")

const createPost = async(req,res) =>{
    try {
        const {title , content } = req.body

        if ( !title || !content){
            return res.status(400).json({message: "Title and content are required" })
        }

        const post = await Post.create({ title, content, author: req.user._id });

        res.status(201).json(post)
    } catch (error) {
        res.status(500).json({message: "Server error " , error: error.message})
    }
}

const getPosts = async(req,res) => {
    try{
        const post = await Post.find()
        res.status(200).json(post)
    } catch(error) {
        res.status(500).json({message: "Server error" , error: error.message})
    }   
}

const getPostsById = async (req,res) => {
    try{
        const post = await Post.findById(req.params.id)

        if(!post) {
            return res.status(404).json({message: "Post not found!"})
        }

        res.status(200).json(post)
    } catch(error){
        res.status(500).json({message: "Server error" , error: error.message})
    }
}

const updatePost = async (req,res) => {
    try{
        const post = await Post.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true , runValidators: true}
        )
        if(!post){
            return res.status(404).json({message: "Post not found!"})
        }
        res.status(200).json(post)
    } catch (error){
        res.status(500).json({message: "Server not found" , error: error.message})
    }
}

const deletePost = async(req,res) => {
    try{
        const post = await Post.findByIdAndDelete(req.params.id)
        if(!post){
            return res.status(404).json({message: "Post not found!"})
        }
        res.status(200).json({message: "Post deleted successfully!"})
    } catch(error){
        res.status(404).json({message: "Server not found" , error: error.message })
    }
}

module.exports = { createPost , getPosts , getPostsById , updatePost , deletePost }