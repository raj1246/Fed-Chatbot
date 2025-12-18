/**
 * @fileoverview Blog data management service with intelligent caching
 * @module services/blogDataManager
 * @author FED KIIT Development Team
 */

import blogAPI from './blogAPI';
import { CONFIG, LOG_PREFIX } from '../config/constants';

/**
 * Blog data manager with caching and utility methods
 * Implements singleton pattern for application-wide cache consistency
 * @class
 */
class BlogDataManager {
    constructor() {
        this.cachedData = null;
        this.lastFetch = null;
        this.cacheTimeout = CONFIG.CACHE.BLOG_DURATION;
        this.isFetching = false;
    }

    /**
     * Get blog posts with smart caching
     * @async
     * @returns {Promise<Array>} Array of blog post objects
     */
    async getBlogs() {
        const now = Date.now();

        // Return cached data if still fresh
        if (
            this.cachedData &&
            this.lastFetch &&
            (now - this.lastFetch < this.cacheTimeout)
        ) {
            console.log(`${LOG_PREFIX.BLOG} Returning cached data`);
            return this.cachedData;
        }

        // Prevent duplicate fetches
        if (this.isFetching) {
            console.log(`${LOG_PREFIX.BLOG} Fetch in progress, waiting...`);
            await new Promise(resolve => setTimeout(resolve, 100));
            return this.getBlogs();
        }

        // Fetch fresh data
        this.isFetching = true;
        try {
            console.log(`${LOG_PREFIX.BLOG} Fetching fresh data from API...`);
            const freshData = await blogAPI.fetchBlogs();

            this.cachedData = freshData;
            this.lastFetch = now;

            console.log(`${LOG_PREFIX.BLOG} Fetched ${freshData.length} blog posts`);
            return freshData;
        } catch (error) {
            console.error(`${LOG_PREFIX.BLOG} Failed to fetch:`, error);
            return this.cachedData || [];
        } finally {
            this.isFetching = false;
        }
    }

    /**
     * Get N most recent blog posts
     * @async
     * @param {number} count - Number of blogs to return (default: 5)
     * @returns {Promise<Array>} Array of recent blog posts
     */
    async getRecentBlogs(count = 5) {
        const blogs = await this.getBlogs();
        return blogs.slice(0, count);
    }

    /**
     * Get the most recent blog post
     * @async
     * @returns {Promise<Object|null>} Most recent blog or null if none exist
     */
    async getMostRecentBlog() {
        const blogs = await this.getBlogs();
        return blogs.length > 0 ? blogs[0] : null;
    }

    /**
     * Force refresh cache
     * @async
     * @returns {Promise<Array>} Fresh blog data
     */
    async refresh() {
        this.lastFetch = null;
        return this.getBlogs();
    }

    /**
     * Clear cache
     * @returns {void}
     */
    clearCache() {
        this.cachedData = null;
        this.lastFetch = null;
        console.log(`${LOG_PREFIX.BLOG} Cache cleared`);
    }

    /**
     * Search blogs by query
     * @async
     * @param {string} query - Search query
     * @returns {Promise<Array>} Array of matching blogs
     */
    async searchBlogs(query) {
        const blogs = await this.getBlogs();
        if (!query || typeof query !== 'string' || query.trim().length === 0) {
            return blogs;
        }

        const lowerQuery = query.toLowerCase();
        return blogs.filter(blog =>
            blog.title?.toLowerCase().includes(lowerQuery) ||
            blog.desc?.toLowerCase().includes(lowerQuery) ||
            blog.summary?.toLowerCase().includes(lowerQuery)
        );
    }

    /**
     * Find blog by ID
     * @async
     * @param {string} id - Blog ID
     * @returns {Promise<Object|undefined>} Blog object or undefined
     */
    async findById(id) {
        const blogs = await this.getBlogs();
        return blogs.find(blog => blog.id === id);
    }

    /**
     * Get blogs by category
     * @async
     * @param {string} category - Category name
     * @returns {Promise<Array>} Array of blogs in category
     */
    async getBlogsByCategory(category) {
        const blogs = await this.getBlogs();
        if (!category) return blogs;

        return blogs.filter(blog =>
            blog.category?.toLowerCase() === category.toLowerCase()
        );
    }

    /**
     * Get cache statistics
     * @returns {Object} Cache stats
     */
    getCacheStats() {
        const now = Date.now();
        const cacheAge = this.lastFetch ? now - this.lastFetch : null;

        return {
            blogCount: this.cachedData?.length || 0,
            lastFetchTime: this.lastFetch,
            cacheAge: cacheAge,
            cacheDuration: this.cacheTimeout,
            isFresh: cacheAge !== null && cacheAge < this.cacheTimeout,
            isFetching: this.isFetching,
        };
    }
}

// Singleton instance for application-wide cache
export const blogDataManager = new BlogDataManager();

// Convenience function for direct access
export const fetchBlogData = () => blogDataManager.getBlogs();

export default blogDataManager;
