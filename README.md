# 🎯 Whack-a-Mole - Three.js Game

A fun and interactive 3D Whack-a-Mole game built with Three.js! Click the moles as fast as you can to achieve the highest score within 60 seconds.

## 🎮 Game Features

- **3D Game Board**: A beautiful 3x3 grid of circular holes in a 3D environment
- **Random Mole Spawning**: Moles randomly appear from different holes
- **60-Second Timer**: Race against time to get the highest score
- **Score Tracking**: Each successful whack adds 10 points to your score
- **Visual Effects**: 
  - Colorful animated background with floating particles
  - Particle explosion effects when whacking moles
  - Smooth mole animations (pop up/down)
  - Dynamic lighting and shadows
- **Responsive Design**: Works on different screen sizes
- **Start/Game Over Screens**: Clean UI with restart functionality

## 🚀 How to Run

1. **Download the files**: Make sure you have `index.html`, `game.js`, and `README.md` in the same folder
2. **Open in browser**: Simply double-click `index.html` or open it in your web browser
3. **Start playing**: Click the "Start Game" button to begin!

No server setup required - the game runs entirely in your browser using Three.js from a CDN.

## 🎯 How to Play

1. **Start the Game**: Click the "Start Game" button on the welcome screen
2. **Watch for Moles**: Moles will randomly pop up from the 9 holes in the 3x3 grid
3. **Click to Whack**: Click on any mole that appears to score points
4. **Race Against Time**: You have exactly 60 seconds to get the highest score possible
5. **See Your Score**: When time runs out, your final score will be displayed
6. **Play Again**: Click "Play Again" to start a new game

## 🎨 Visual Features

- **Animated Background**: Colorful gradient background that shifts continuously
- **3D Environment**: Realistic lighting with shadows and depth
- **Particle Effects**: Golden particle explosions when you successfully whack a mole
- **Smooth Animations**: Moles smoothly pop up and down with realistic timing
- **Dynamic Camera**: Subtle camera movement adds life to the scene
- **Floating Particles**: Background particles that slowly rotate around the scene

## 🛠️ Technical Details

- **Framework**: Three.js for 3D graphics
- **Language**: Vanilla JavaScript (ES6+)
- **Graphics**: WebGL rendering with antialiasing
- **Physics**: Raycasting for accurate mouse interaction
- **Animation**: RequestAnimationFrame for smooth 60fps animations
- **Responsive**: Automatically adapts to window resizing

## 🎮 Game Mechanics

- **Mole Spawning**: Moles appear randomly every 1.5-3.5 seconds
- **Mole Duration**: Each mole stays visible for 1-3 seconds
- **Scoring**: +10 points per successful whack
- **Timer**: 60-second countdown timer
- **Interaction**: Click directly on visible moles to whack them

## 🎯 Tips for High Scores

- **Stay Focused**: Keep your eyes moving across all 9 holes
- **Quick Reactions**: Click as soon as you see a mole appear
- **Don't Miss**: Each mole you miss is a lost opportunity for points
- **Practice**: The more you play, the better your reaction time becomes!

## 🌟 Browser Compatibility

The game works best in modern browsers that support WebGL:
- Chrome (recommended)
- Firefox
- Safari
- Edge

## 📁 File Structure

```
vibe-game/
├── index.html      # Main HTML file with UI and styling
├── game.js         # Complete Three.js game logic
└── README.md       # This file
```

Enjoy playing Whack-a-Mole! 🎯✨
