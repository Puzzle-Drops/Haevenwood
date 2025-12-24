// ============================================
// HAEVENWOOD - DUNGEON GENERATION
// BSP (Binary Space Partitioning) dungeon generator
// ============================================

import * as C from '../config/constants.js';
import * as F from '../config/formulas.js';

// === BSP NODE ===

class BSPNode {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.left = null;
        this.right = null;
        this.room = null;
        this.corridor = null;
    }
    
    /**
     * Check if this is a leaf node
     */
    isLeaf() {
        return this.left === null && this.right === null;
    }
    
    /**
     * Get all leaf nodes (rooms)
     */
    getLeaves() {
        if (this.isLeaf()) {
            return [this];
        }
        
        let leaves = [];
        if (this.left) leaves = leaves.concat(this.left.getLeaves());
        if (this.right) leaves = leaves.concat(this.right.getLeaves());
        return leaves;
    }
    
    /**
     * Get room center point
     */
    getRoomCenter() {
        if (this.room) {
            return {
                x: this.room.x + this.room.width / 2,
                y: this.room.y + this.room.height / 2
            };
        }
        return null;
    }
}

// === BSP DUNGEON GENERATOR ===

export class DungeonGenerator {
    constructor() {
        this.minRoomSize = 6;  // World units
        this.maxRoomSize = 15; // World units
        this.roomPadding = 1;  // World units padding inside partition
        this.corridorWidth = 2; // World units
    }
    
    /**
     * Generate a dungeon for the given tier
     */
    generate(tier) {
        // Get dungeon size from formulas
        const size = F.getDungeonSize(tier);
        
        // Convert to world units (the formulas return large values, scale down)
        // Design doc: 800 + tier * 20 for width, but we use world units
        // Scale: roughly 1/10 of those values for world units
        const width = Math.floor(size.width / 10);
        const height = Math.floor(size.height / 10);
        
        // Adjust room sizes based on tier
        this.minRoomSize = Math.max(5, 6 - Math.floor(tier / 20));
        this.maxRoomSize = Math.max(10, 15 - Math.floor(tier / 25));
        
        // Create root BSP node
        const root = new BSPNode(0, 0, width, height);
        
        // Split recursively
        this.splitNode(root, 0);
        
        // Generate rooms in leaf nodes
        const leaves = root.getLeaves();
        for (const leaf of leaves) {
            this.createRoom(leaf);
        }
        
        // Connect rooms with corridors
        const corridors = this.connectRooms(root);
        
        // Get rooms array
        const rooms = leaves.map(leaf => leaf.room).filter(r => r !== null);
        
        // Find spawn point (center of first/largest room)
        let largestRoom = rooms[0];
        for (const room of rooms) {
            if (room.width * room.height > largestRoom.width * largestRoom.height) {
                largestRoom = room;
            }
        }
        
        const spawnPoint = {
            x: largestRoom.x + largestRoom.width / 2,
            y: largestRoom.y + largestRoom.height / 2
        };
        
        // Calculate valid spawn positions for enemies (inside rooms, not in corridors)
        const spawnPositions = this.calculateSpawnPositions(rooms, corridors, spawnPoint);
        
        return {
            width,
            height,
            rooms,
            corridors,
            spawnPoint,
            spawnPositions,
            bounds: {
                minX: 0,
                minY: 0,
                maxX: width,
                maxY: height
            }
        };
    }
    
    /**
     * Recursively split a BSP node
     */
    splitNode(node, depth) {
        // Stop conditions
        const maxDepth = 5;
        const minPartitionSize = this.minRoomSize * 2 + this.roomPadding * 2;
        
        if (depth >= maxDepth) return;
        if (node.width < minPartitionSize && node.height < minPartitionSize) return;
        
        // Determine split direction
        // Prefer splitting the longer dimension
        let splitHorizontal;
        if (node.width > node.height * 1.25) {
            splitHorizontal = false; // Split vertically (left/right)
        } else if (node.height > node.width * 1.25) {
            splitHorizontal = true; // Split horizontally (top/bottom)
        } else {
            splitHorizontal = Math.random() < 0.5;
        }
        
        // Calculate split position with variance
        const splitVariance = C.DUNGEON.splitVariance || 0.3;
        const splitRatio = 0.5 + (Math.random() - 0.5) * 2 * splitVariance;
        
        if (splitHorizontal) {
            const splitY = Math.floor(node.height * splitRatio);
            
            // Check minimum sizes
            if (splitY < minPartitionSize / 2 || node.height - splitY < minPartitionSize / 2) {
                return;
            }
            
            node.left = new BSPNode(node.x, node.y, node.width, splitY);
            node.right = new BSPNode(node.x, node.y + splitY, node.width, node.height - splitY);
        } else {
            const splitX = Math.floor(node.width * splitRatio);
            
            if (splitX < minPartitionSize / 2 || node.width - splitX < minPartitionSize / 2) {
                return;
            }
            
            node.left = new BSPNode(node.x, node.y, splitX, node.height);
            node.right = new BSPNode(node.x + splitX, node.y, node.width - splitX, node.height);
        }
        
        // Recursively split children
        this.splitNode(node.left, depth + 1);
        this.splitNode(node.right, depth + 1);
    }
    
    /**
     * Create a room inside a leaf node
     */
    createRoom(node) {
        // Room must fit inside the partition with padding
        const maxWidth = node.width - this.roomPadding * 2;
        const maxHeight = node.height - this.roomPadding * 2;
        
        // Random room size within constraints
        const roomWidth = Math.max(
            this.minRoomSize,
            Math.min(this.maxRoomSize, F.randomInt(this.minRoomSize, maxWidth))
        );
        const roomHeight = Math.max(
            this.minRoomSize,
            Math.min(this.maxRoomSize, F.randomInt(this.minRoomSize, maxHeight))
        );
        
        // Random position within partition
        const roomX = node.x + this.roomPadding + 
            Math.floor(Math.random() * Math.max(0, maxWidth - roomWidth));
        const roomY = node.y + this.roomPadding + 
            Math.floor(Math.random() * Math.max(0, maxHeight - roomHeight));
        
        node.room = {
            x: roomX,
            y: roomY,
            width: roomWidth,
            height: roomHeight,
            centerX: roomX + roomWidth / 2,
            centerY: roomY + roomHeight / 2
        };
    }
    
    /**
     * Connect rooms with corridors following BSP tree
     */
    connectRooms(node) {
        const corridors = [];
        
        if (!node.isLeaf() && node.left && node.right) {
            // Get centers of children's rooms
            const leftCenter = this.getNodeCenter(node.left);
            const rightCenter = this.getNodeCenter(node.right);
            
            if (leftCenter && rightCenter) {
                // Create L-shaped corridor
                const corridor = this.createCorridor(leftCenter, rightCenter);
                corridors.push(...corridor);
            }
            
            // Recursively connect children
            corridors.push(...this.connectRooms(node.left));
            corridors.push(...this.connectRooms(node.right));
        }
        
        return corridors;
    }
    
    /**
     * Get the center point of a node (from its room or averaged from children)
     */
    getNodeCenter(node) {
        if (node.room) {
            return { x: node.room.centerX, y: node.room.centerY };
        }
        
        // Average of children centers
        const leftCenter = node.left ? this.getNodeCenter(node.left) : null;
        const rightCenter = node.right ? this.getNodeCenter(node.right) : null;
        
        if (leftCenter && rightCenter) {
            return {
                x: (leftCenter.x + rightCenter.x) / 2,
                y: (leftCenter.y + rightCenter.y) / 2
            };
        }
        
        return leftCenter || rightCenter;
    }
    
    /**
     * Create an L-shaped corridor between two points
     */
    createCorridor(start, end) {
        const corridors = [];
        const halfWidth = this.corridorWidth / 2;
        
        // Decide if we go horizontal first or vertical first (randomly)
        if (Math.random() < 0.5) {
            // Horizontal then vertical
            // Horizontal segment
            corridors.push({
                x: Math.min(start.x, end.x) - halfWidth,
                y: start.y - halfWidth,
                width: Math.abs(end.x - start.x) + this.corridorWidth,
                height: this.corridorWidth
            });
            // Vertical segment
            corridors.push({
                x: end.x - halfWidth,
                y: Math.min(start.y, end.y) - halfWidth,
                width: this.corridorWidth,
                height: Math.abs(end.y - start.y) + this.corridorWidth
            });
        } else {
            // Vertical then horizontal
            // Vertical segment
            corridors.push({
                x: start.x - halfWidth,
                y: Math.min(start.y, end.y) - halfWidth,
                width: this.corridorWidth,
                height: Math.abs(end.y - start.y) + this.corridorWidth
            });
            // Horizontal segment
            corridors.push({
                x: Math.min(start.x, end.x) - halfWidth,
                y: end.y - halfWidth,
                width: Math.abs(end.x - start.x) + this.corridorWidth,
                height: this.corridorWidth
            });
        }
        
        return corridors;
    }
    
    /**
     * Calculate valid spawn positions for enemies
     */
    calculateSpawnPositions(rooms, corridors, playerSpawn, minDistFromPlayer = 8) {
        const positions = [];
        
        // Add positions from rooms
        for (const room of rooms) {
            // Create a grid of possible spawn points
            const gridStep = 2; // World units between spawn points
            
            for (let x = room.x + 1; x < room.x + room.width - 1; x += gridStep) {
                for (let y = room.y + 1; y < room.y + room.height - 1; y += gridStep) {
                    // Check distance from player spawn
                    const dist = F.distance(x, y, playerSpawn.x, playerSpawn.y);
                    
                    if (dist >= minDistFromPlayer) {
                        positions.push({ x, y, roomIndex: rooms.indexOf(room) });
                    }
                }
            }
        }
        
        return positions;
    }
    
    /**
     * Check if a point is inside the dungeon (room or corridor)
     */
    isInsideDungeon(x, y, rooms, corridors) {
        // Check rooms
        for (const room of rooms) {
            if (x >= room.x && x <= room.x + room.width &&
                y >= room.y && y <= room.y + room.height) {
                return true;
            }
        }
        
        // Check corridors
        for (const corridor of corridors) {
            if (x >= corridor.x && x <= corridor.x + corridor.width &&
                y >= corridor.y && y <= corridor.y + corridor.height) {
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * Find path between two points using A* (simplified)
     * For now, returns direct line if in same room, or through corridors
     */
    findPath(startX, startY, endX, endY, rooms, corridors) {
        // Simple implementation: direct line if close, otherwise waypoints
        const dist = F.distance(startX, startY, endX, endY);
        
        if (dist < 5) {
            return [{ x: endX, y: endY }];
        }
        
        // Find which room each point is in
        const startRoom = this.findRoom(startX, startY, rooms);
        const endRoom = this.findRoom(endX, endY, rooms);
        
        if (startRoom === endRoom && startRoom !== null) {
            // Same room, direct path
            return [{ x: endX, y: endY }];
        }
        
        // Different rooms - go through center of rooms
        // This is a simplified pathfinding
        if (startRoom) {
            return [
                { x: startRoom.centerX, y: startRoom.centerY },
                { x: endX, y: endY }
            ];
        }
        
        return [{ x: endX, y: endY }];
    }
    
    /**
     * Find which room a point is in
     */
    findRoom(x, y, rooms) {
        for (const room of rooms) {
            if (x >= room.x && x <= room.x + room.width &&
                y >= room.y && y <= room.y + room.height) {
                return room;
            }
        }
        return null;
    }
}

// === SINGLETON ===
export const dungeonGenerator = new DungeonGenerator();
