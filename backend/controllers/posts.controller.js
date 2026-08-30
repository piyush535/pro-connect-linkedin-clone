import bcrypt from 'bcrypt'
import crypto from 'crypto'
import User from '../models/user.model.js'
import Post from '../models/posts.model.js'
import Comment from '../models/comments.model.js'

export const activeCheck = async(req, res) => {

    return res.status(200).json({message: "RUNNING"});

}

export const createPost = async (req, res) => {
    const { token, body } = req.body;

    try {
        const user = await User.findOne({ token });

        if(!user) {
            return res.status(404).json({ message: "User does not exist"});
        }

        const post = new Post({
            userId: user._id,
            body: req.body.body,
            media: req.file ? req.file.filename : "",
            fileType: req.file ? req.file.mimetype.split("/")[1] || req.file.mimetype : "",
        })

        await post.save();

        return res.status(200).json({ message: "Post created successfully" });
        
    } catch(error) {
        return res.status(500).json({ message: error.message });
    }
}

export const getAllPosts = async (req, res) => {
    try {
        const posts = await Post.find().populate('userId', 'name username email profilePicture');
        return res.json({ posts });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

export const deletePost = async (req, res) => {

    const { token, postId } = req.body;

    try {
        const user = await User.findOne({ token: token }).select('_id');

        if(!user) {
            return res.status(404).json({ message: "User does not exist"});
        }

        const post = await Post.findOne({ _id: postId });

        if(!post) {
            return res.status(404).json({ message: "Post does not exist"});
        }

        if(post.userId.toString() !== user._id.toString()) {
            return res.status(403).json({ message: "Unauthorized to delete this post"});
        }

        await Post.deleteOne({ _id: postId });

        return res.status(200).json({ message: "Post deleted successfully" });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

export const commentPost = async (req, res) => {
    const { token, postId, commentBody } = req.body;

    try {
        const user = await User.findOne({ token: token }).select('_id');

        if(!user) {
            return res.status(404).json({ message: "User does not exist"});
        }

        const post = await Post.findOne({ _id: postId });

        if(!post) {
            return res.status(404).json({ message: "Post does not exist"});
        }

        const comment = new Comment({
            userId: user._id,
            postId: post._id,
            body: commentBody
        })

        await comment.save();

        return res.status(200).json({ message: "Comment added successfully" });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

export const get_comments_by_post = async (req, res) => {
    const { post_id } = req.query;

    try {
        const post = await Post.findOne({ _id: post_id });

        if(!post) {
            return res.status(404).json({ message: "Post does not exist"});
        }

        const comments = await Comment.find({postId: post_id}).populate("userId", "username name profilePicture");

        return res.json( comments.reverse() );

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }

}

export const delete_comment_of_user = async (req, res) => {
    const {token, comment_id} = req.body;

    try {
        const user = await User.findOne({ token: token }).select('_id');
        
        if(!user) {
            return res.status(404).json({ message: "User does not exist"});
        }

        const comment = await Comment.findOne({ _id: comment_id });

        if(!comment) {
            return res.status(404).json({ message: "Comment does not exist"});
        }

        if(comment.userId.toString() !== user._id.toString()) {
            return res.status(401).json({ message: "Unauthorized to delete this comment"});
        }

        await Comment.deleteOne({ _id: comment_id });

        return res.json({ message: "Comment deleted successfully" });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

export const increment_likes = async (req, res) => {
    const { postId } = req.body;

    try {
        const post = await Post.findOne({ _id: postId });

        if(!post) {
            return res.status(404).json({ message: "Post does not exist"});
        }

        post.likes += 1;
        await post.save();

        return res.json({ message: "Likes incremented successfully", likes: post.likes });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}