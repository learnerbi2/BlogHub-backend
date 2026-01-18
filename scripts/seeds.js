const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Post = require('../models/Post');

dotenv.config();

const sampleUsers = [
  { username: 'alice', email: 'alice@example.com', password: 'password123' },
  { username: 'bob', email: 'bob@example.com', password: 'password123' },
  { username: 'charlie', email: 'charlie@example.com', password: 'password123' }
];

const samplePosts = [
  {
    title: 'Getting Started with React',
    content: 'React is a JavaScript library for building user interfaces. It lets you compose complex UIs from small and isolated pieces of code called components. This tutorial will guide you through the basics.',
    imageURL: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800'
  },
  {
    title: 'Node.js Best Practices',
    content: 'Node.js is a powerful platform for building scalable applications. In this post, we explore best practices including error handling, security considerations, and performance optimization techniques.',
    imageURL: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=800'
  },
  {
    title: 'MongoDB Schema Design',
    content: 'Designing an effective MongoDB schema requires understanding your application needs. Learn about embedding vs referencing, indexing strategies, and schema validation to build efficient databases.',
    imageURL: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800'
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://bamnerohit29_db_user:%23Bi2rohit@cluster0.krcgjtu.mongodb.net/?appName=Cluster0');
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Post.deleteMany({});
    console.log('Cleared existing data');

    // Create users
    const users = await User.create(sampleUsers);
    console.log(`Created ${users.length} users`);

    // Create posts
    const posts = [];
    for (let i = 0; i < samplePosts.length; i++) {
      const user = users[i % users.length];
      posts.push({
        ...samplePosts[i],
        username: user.username,
        userId: user._id
      });
    }
    await Post.create(posts);
    console.log(`Created ${posts.length} posts`);

    console.log('✅ Seed completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  }
}

seed();

