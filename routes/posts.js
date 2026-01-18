const express = require('express');
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// GET /api/posts?search=&page=&limit=
router.get('/', async (req, res, next) => {
  try {
    const { search = '', page = 1, limit = 10 } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    
    if (pageNum < 1 || limitNum < 1 || limitNum > 100) {
      throw new AppError(
        'Invalid pagination parameters',
        400,
        'Page must be >= 1 and limit must be between 1 and 100'
      );
    }

    // Build query
    let query = {};
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } }
      ];
    }

    // Execute query with pagination
    const skip = (pageNum - 1) * limitNum;
    const [posts, total] = await Promise.all([
      Post.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Post.countDocuments(query)
    ]);

    res.json({
      posts,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
        hasMore: skip + posts.length < total
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/posts/:id
router.get('/:id', async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      throw new AppError(
        'Post not found',
        404,
        `No post found with ID: ${req.params.id}`
      );
    }

    res.json(post);
  } catch (error) {
    next(error);
  }
});

// POST /api/posts (authenticated)
router.post('/', auth, async (req, res, next) => {
  try {
    const { title, content, imageURL } = req.body;

    // Validation
    if (!title || !content) {
      throw new AppError(
        'Validation error',
        400,
        'Title and content are required'
      );
    }

    if (title.length < 5 || title.length > 120) {
      throw new AppError(
        'Validation error',
        400,
        'Title must be between 5 and 120 characters'
      );
    }

    if (content.length < 50) {
      throw new AppError(
        'Validation error',
        400,
        'Content must be at least 50 characters'
      );
    }

    if (imageURL && !imageURL.match(/^https?:\/\/.+/)) {
      throw new AppError(
        'Validation error',
        400,
        'Image URL must be a valid URL starting with http:// or https://'
      );
    }

    // Create post
    const post = await Post.create({
      title,
      content,
      imageURL,
      username: req.user.username,
      userId: req.user.userId
    });

    res.status(201).json({
      message: 'Post created successfully',
      post
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/posts/:id (authenticated + owner)
router.put('/:id', auth, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      throw new AppError(
        'Post not found',
        404,
        `No post found with ID: ${req.params.id}`
      );
    }

    // Check ownership
    if (post.username !== req.user.username) {
      throw new AppError(
        'Forbidden',
        403,
        'You can only update your own posts'
      );
    }

    const { title, content, imageURL } = req.body;

    // Validation
    if (title !== undefined) {
      if (title.length < 5 || title.length > 120) {
        throw new AppError(
          'Validation error',
          400,
          'Title must be between 5 and 120 characters'
        );
      }
      post.title = title;
    }

    if (content !== undefined) {
      if (content.length < 50) {
        throw new AppError(
          'Validation error',
          400,
          'Content must be at least 50 characters'
        );
      }
      post.content = content;
    }

    if (imageURL !== undefined) {
      if (imageURL && !imageURL.match(/^https?:\/\/.+/)) {
        throw new AppError(
          'Validation error',
          400,
          'Image URL must be a valid URL starting with http:// or https://'
        );
      }
      post.imageURL = imageURL;
    }

    await post.save();

    res.json({
      message: 'Post updated successfully',
      post
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/posts/:id (authenticated + owner)
router.delete('/:id', auth, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      throw new AppError(
        'Post not found',
        404,
        `No post found with ID: ${req.params.id}`
      );
    }

    // Check ownership
    if (post.username !== req.user.username) {
      throw new AppError(
        'Forbidden',
        403,
        'You can only delete your own posts'
      );
    }

    await post.deleteOne();

    res.json({
      message: 'Post deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;