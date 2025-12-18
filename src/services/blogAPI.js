/**
 * @fileoverview Blog API service for fetching blog posts from FED backend
 * @module services/blogAPI
 * @author FED KIIT Development Team
 * @requires axios
 * @requires config/constants
 */

import axios from 'axios';
import { CONFIG, HTTP_STATUS, LOG_PREFIX } from '../config/constants';

/**
 * Blog API service
 * @namespace blogAPI
 */
const blogAPI = {
    /**
     * Fetch all blog posts from FED backend
     * Implements sorting by date (newest first)
     * @async
     * @returns {Promise<Array>} Sorted array of blog posts
     * @throws {Error} Logs error but returns empty array to prevent crashes
     */
    fetchBlogs: async () => {
        try {
            const url = `${CONFIG.API.BASE_URL}${CONFIG.API.BLOG_ENDPOINT}`;
            const response = await axios.get(url, {
                timeout: 10000, // 10 second timeout
            });

            if (response.status === HTTP_STATUS.OK && response.data?.success) {
                const blogs = response.data.blogs || [];

                // Sort by date (newest first)
                const sortedBlogs = blogs.sort((a, b) => {
                    const dateA = new Date(a.date);
                    const dateB = new Date(b.date);
                    return dateB.getTime() - dateA.getTime();
                });

                console.log(`${LOG_PREFIX.BLOG} Fetched ${sortedBlogs.length} blog posts`);
                return sortedBlogs;
            }

            console.warn(`${LOG_PREFIX.BLOG} Unexpected API response format`);
            return [];
        } catch (error) {
            console.error(`${LOG_PREFIX.BLOG} Error fetching blogs:`, error.message);
            return [];
        }
    },

    /**
     * Find single blog by ID
     * @async
     * @param {string} id - Blog ID to search for
     * @returns {Promise<Object|undefined>} Blog object or undefined if not found
     */
    findById: async (id) => {
        if (!id || typeof id !== 'string') {
            console.warn(`${LOG_PREFIX.BLOG} Invalid ID parameter`);
            return undefined;
        }

        const blogs = await blogAPI.fetchBlogs();
        return blogs.find(blog => blog.id === id);
    },

    /**
     * Get N most recent blog posts
     * @async
     * @param {number} count - Number of blogs to return (default: 5)
     * @returns {Promise<Array>} Array of recent blog posts
     */
    getRecentBlogs: async (count = 5) => {
        const blogs = await blogAPI.fetchBlogs();
        return blogs.slice(0, count);
    },

    /**
     * Search blogs by title or description
     * @async
     * @param {string} query - Search query
     * @returns {Promise<Array>} Array of matching blogs
     */
    searchBlogs: async (query) => {
        if (!query || typeof query !== 'string' || query.trim().length === 0) {
            console.warn(`${LOG_PREFIX.BLOG} Invalid search query`);
            return [];
        }

        const blogs = await blogAPI.fetchBlogs();
        const lowerQuery = query.toLowerCase();

        return blogs.filter(blog =>
            blog.title?.toLowerCase().includes(lowerQuery) ||
            blog.desc?.toLowerCase().includes(lowerQuery) ||
            blog.summary?.toLowerCase().includes(lowerQuery)
        );
    },

    /**
     * Get blogs by category
     * @async
     * @param {string} category - Category to filter by
     * @returns {Promise<Array>} Array of blogs in category
     */
    getBlogsByCategory: async (category) => {
        if (!category || typeof category !== 'string') {
            console.warn(`${LOG_PREFIX.BLOG} Invalid category parameter`);
            return [];
        }

        const blogs = await blogAPI.fetchBlogs();
        return blogs.filter(blog =>
            blog.category?.toLowerCase() === category.toLowerCase()
        );
    },

    /**
     * Get blogs by author
     * @async
     * @param {string} authorName - Author name to search for
     * @returns {Promise<Array>} Array of blogs by author
     */
    getBlogsByAuthor: async (authorName) => {
        if (!authorName || typeof authorName !== 'string') {
            console.warn(`${LOG_PREFIX.BLOG} Invalid author name parameter`);
            return [];
        }

        const blogs = await blogAPI.fetchBlogs();
        const lowerAuthorName = authorName.toLowerCase();

        return blogs.filter(blog => {
            if (typeof blog.author === 'string') {
                return blog.author.toLowerCase().includes(lowerAuthorName);
            }
            if (typeof blog.author === 'object' && blog.author !== null) {
                const authorStr = JSON.stringify(blog.author).toLowerCase();
                return authorStr.includes(lowerAuthorName);
            }
            return false;
        });
    }
};

export default blogAPI;
