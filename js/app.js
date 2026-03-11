// User Authentication and State Management

// Initialize mock data if empty
if (!localStorage.getItem('users')) {
  localStorage.setItem('users', JSON.stringify([
    { username: 'ChefMaster', uploads: 45, streak: 12, uploadDates: [] },
    { username: 'FoodieG', uploads: 32, streak: 8, uploadDates: [] },
    { username: 'BudgetCook', uploads: 28, streak: 5, uploadDates: [] }
  ]));
}

// ensure every stored user has an uploadDates array (migration)
(function ensureUploadDates() {
  const users = JSON.parse(localStorage.getItem('users')) || [];
  let changed = false;
  users.forEach(u => {
    if (!u.uploadDates) {
      u.uploadDates = [];
      changed = true;
    }
  });
  if (changed) localStorage.setItem('users', JSON.stringify(users));
})();

// Check logged in user
const currentUser = localStorage.getItem('currentUser');

// Global Auth Navigation Checks
function checkAuth(redirectIfNotAuth = false) {
  const loginLink = document.getElementById('nav-login');
  
  if (currentUser) {
    if (loginLink) {
      loginLink.textContent = `Logout (${currentUser})`;
      loginLink.href = "#";
      loginLink.onclick = (e) => {
        e.preventDefault();
        localStorage.removeItem('currentUser');
        window.location.reload();
      };
    }
  } else {
    if (loginLink) {
      loginLink.textContent = "Login / Sign Up";
      loginLink.href = "auth.html";
    }
    if (redirectIfNotAuth) {
      window.location.href = "auth.html";
    }
  }
}

// helper to calculate current streak from uploadDates array
function calculateStreak(uploadDates = []) {
  if (uploadDates.length === 0) return 0;
  // sort descending using simple string compare (YYYY-MM-DD)
  const sorted = [...uploadDates].sort((a,b) => b.localeCompare(a));
  let streak = 0;
  let current = new Date();
  for (let dateStr of sorted) {
    const d = new Date(dateStr);
    const diff = Math.floor((current - d) / (1000 * 60 * 60 * 24));
    if (diff === 0 || diff === 1) {
      streak += 1;
      // move current back one day if we matched today or yesterday
      current.setDate(current.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

// expose helper for outside scripts
window.calculateStreak = calculateStreak;

// Logic for Auth Page
function setupAuthPage() {
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const toggleBtn = document.getElementById('toggle-auth-btn');
  const authTitle = document.getElementById('auth-title');

  let isLogin = true;

  if(toggleBtn) {
    toggleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      isLogin = !isLogin;
      if (isLogin) {
        authTitle.textContent = "Welcome Back";
        loginForm.style.display = "block";
        signupForm.style.display = "none";
        toggleBtn.innerHTML = "Don't have an account? <a>Sign Up</a>";
      } else {
        authTitle.textContent = "Create an Account";
        loginForm.style.display = "none";
        signupForm.style.display = "block";
        toggleBtn.innerHTML = "Already have an account? <a>Login</a>";
      }
    });

    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = document.getElementById('login-username').value;
      // Mock login validation
      let users = JSON.parse(localStorage.getItem('users'));
      let user = users.find(u => u.username === username);
      if(!user) {
        // Create if doesn't exist for simplicity in this mock
        user = { username, uploads: 0, streak: 0 };
        users.push(user);
        localStorage.setItem('users', JSON.stringify(users));
      }
      localStorage.setItem('currentUser', username);
      window.location.href = "index.html";
    });

    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const username = document.getElementById('signup-username').value;
      let users = JSON.parse(localStorage.getItem('users'));
      if(users.find(u => u.username === username)) {
        alert("User already exists!");
        return;
      }
      const newUser = { username, uploads: 0, streak: 0 };
      users.push(newUser);
      localStorage.setItem('users', JSON.stringify(users));
      localStorage.setItem('currentUser', username);
      window.location.href = "index.html";
    });
  }
}

// Logic for Dashboard (Leaderboard)
function renderLeaderboard() {
  const leaderboardList = document.getElementById('leaderboard-list');
  if(!leaderboardList) return;

  const users = JSON.parse(localStorage.getItem('users')) || [];
  
  // compute dynamic streaks before sorting
  users.forEach(u => {
    u.streak = calculateStreak(u.uploadDates);
    u.uploads = u.uploadDates.length;
  });
  // Rank by streak (max consecutive days) then by total uploads
  users.sort((a, b) => {
    if(b.streak === a.streak) {
      return b.uploads - a.uploads;
    }
    return b.streak - a.streak;
  });

  leaderboardList.innerHTML = '';
  users.forEach((user, index) => {
    const item = document.createElement('div');
    item.className = 'leaderItem';
    
    // Highlight current user
    if(user.username === currentUser) {
      item.style.border = "1px solid var(--primary-color)";
    }

    item.innerHTML = `
      <div class="rank-info">
        <div class="rank-badge">${index + 1}</div>
        <span class="user-name">${user.username} ${user.username === currentUser ? '(You)' : ''}</span>
      </div>
      <div class="user-stats">
        <div><span class="stat-value">${user.streak}</span> Day Streak 🔥</div>
        <div style="font-size: 0.8rem; color: var(--text-secondary)">${user.uploads} total uploads</div>
      </div>
    `;
    leaderboardList.appendChild(item);
  });
}

// new function to populate meal leaderboard
function renderMealLeaderboard() {
  const mealList = document.getElementById('meal-leaderboard');
  if(!mealList) return;

  // sort by combined likes+comments descending
  const sorted = [...meals].sort((a,b) => (b.likes + b.comments) - (a.likes + a.comments));
  const top10 = sorted.slice(0,10);

  mealList.innerHTML = '';
  top10.forEach((meal, index) => {
    const item = document.createElement('div');
    item.className = 'leaderItem';
    item.innerHTML = `
      <div class="rank-info">
        <div class="rank-badge">${index + 1}</div>
        <span class="user-name">${meal.name}</span>
      </div>
      <div class="user-stats">
        <div><span class="stat-value">${meal.likes + meal.comments}</span> engagements</div>
        <div style="font-size: 0.8rem; color: var(--text-secondary)">likes ${meal.likes}, comments ${meal.comments}</div>
      </div>
    `;
    mealList.appendChild(item);
  });
}


// Logic for Upload View Tracking
function setupUploadPage() {
  const btnTrack = document.getElementById('btn-track-upload');
  if(btnTrack) {
    btnTrack.addEventListener('click', () => {
      let users = JSON.parse(localStorage.getItem('users'));
      let userIdx = users.findIndex(u => u.username === currentUser);
      
      if(userIdx !== -1) {
        const today = new Date().toISOString().split('T')[0];
        const u = users[userIdx];
        // only add date once per day
        if (u.uploadDates[u.uploadDates.length - 1] !== today) {
          u.uploadDates.push(today);
        }
        // recompute derived values
        u.streak = calculateStreak(u.uploadDates);
        u.uploads = u.uploadDates.length;
        localStorage.setItem('users', JSON.stringify(users));
      }

      // Cool interaction
      btnTrack.innerHTML = "✅ Recorded! Redirecting...";
      btnTrack.style.background = "var(--success-color)";
      
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1500);
    });
  }
}

// Mock Meal Data
const meals = [
  {
    id: 1,
    name: "Spicy Honey Garlic Chicken",
    author: "ChefMaster",
    image: "images/meal_chicken.png",
    likes: 624,
    comments: 18,
    price: "KES 12.50",
    ingredients: "Chicken Breast, Honey, Garlic, Soy Sauce, Chili Flakes",
    instructions: "1. Dice chicken. 2. Fry until golden. 3. Mix honey, garlic, soy sauce, and chili. 4. Simmer until thick and coat chicken.",
    isTop: true
  },
  {
    id: 2,
    name: "Creamy Tuscan Pasta",
    author: "FoodieG",
    image: "images/meal_pasta.png",
    likes: 98,
    comments: 1200,
    price: "KES 8.00",
    ingredients: "Penne Pasta, Heavy Cream, Sun-dried Tomatoes, Spinach, Parmesan",
    instructions: "1. Boil pasta. 2. Sauté garlic and tomatoes. 3. Add cream and spinach. 4. Toss with pasta and cheese.",
    isTop: true
  },
  {
    id: 3,
    name: "Budget Tacos",
    author: "BudgetCook",
    image: "images/meal_tacos.png",
    likes: 85,
    comments: 24,
    price: "KES 355.00",
    ingredients: "Tortillas, Ground Beef, Taco Seasoning, Cheese, Lettuce",
    instructions: "1. Brown beef and mix in seasoning. 2. Heat tortillas. 3. Assemble with toppings. Enjoy!",
    isTop: true
  },
  {
    id: 4,
    name: "Avocado Toast with Egg",
    author: "HealthyEats",
    image: "images/meal_avocado.png",
    likes: 67,
    comments: 8,
    price: "KES 250.00",
    ingredients: "Sourdough Bread, Avocado, Egg, Chili Flakes, Lime",
    instructions: "1. Toast bread. 2. Mash avocado with lime. 3. Fry egg. 4. Assemble and sprinkle chili flakes.",
    isTop: false
  },
  {
    id: 5,
    name: "Classic Margherita Pizza",
    author: "PizzaLover",
    image: "images/meal_pizza.png",
    likes: 112,
    comments: 30,
    price: "KES 1100.00",
    ingredients: "Pizza Dough, Tomato Sauce, Fresh Mozzarella, Basil, Olive Oil",
    instructions: "1. Stretch dough. 2. Spread sauce and add cheese. 3. Bake at highest heat. 4. Top with fresh basil.",
    isTop: false
  }
];

// Carousel Logic – displays top meals sorted by combined likes + comments
function initCarousel() {
  const track = document.getElementById('carousel-track');
  const indicatorsContainer = document.getElementById('carousel-indicators');
  if(!track || !indicatorsContainer) return;

  // pick meals with highest combined likes+comments
  const sorted = [...meals].sort((a,b) => (b.likes + b.comments) - (a.likes + a.comments));
  const topMeals = sorted.slice(0,5); // show top 5 by default
  
  topMeals.forEach((meal, index) => {
    // Add slide
    const slide = document.createElement('div');
    slide.className = 'carousel-slide';
    slide.innerHTML = `
      <img src="${meal.image}" alt="${meal.name}">
      <div class="carousel-caption">
        <h3>${meal.name}</h3>
        <p>By ${meal.author}</p>
      </div>
    `;
    track.appendChild(slide);

    // Add indicator
    const dot = document.createElement('div');
    dot.className = `dot ${index === 0 ? 'active' : ''}`;
    dot.dataset.index = index;
    indicatorsContainer.appendChild(dot);
  });

  let currentIndex = 0;
  function updateCarousel(index) {
    track.style.transform = `translateX(-${index * 100}%)`;
    document.querySelectorAll('.dot').forEach((d, i) => {
      d.classList.toggle('active', i === index);
    });
  }

  document.getElementById('carousel-next').addEventListener('click', () => {
    currentIndex = (currentIndex + 1) % topMeals.length;
    updateCarousel(currentIndex);
  });

  document.getElementById('carousel-prev').addEventListener('click', () => {
    currentIndex = (currentIndex - 1 + topMeals.length) % topMeals.length;
    updateCarousel(currentIndex);
  });

  // Auto rotate
  setInterval(() => {
    currentIndex = (currentIndex + 1) % topMeals.length;
    updateCarousel(currentIndex);
  }, 5000);
}

// Meal Grid & Interactions Logic
function renderMeals() {
  const grid = document.getElementById('meal-grid');
  if(!grid) return;

  grid.innerHTML = '';
  meals.forEach(meal => {
    const card = document.createElement('div');
    card.className = 'meal-card';
    card.innerHTML = `
      <div class="meal-img-container">
        <img src="${meal.image}" alt="${meal.name}">
      </div>
      <div class="meal-details">
        <h3>${meal.name}</h3>
        <div class="meal-meta">
          <span>By ${meal.author}</span>
          <span style="color: var(--primary-color); font-weight: bold;">${meal.price}</span>
        </div>
        <div class="meal-actions">
          <div class="interaction-group">
            <button class="action-btn like-btn" onclick="toggleLike(this, ${meal.likes})">
              ❤️ <span>${meal.likes}</span>
            </button>
            <button class="action-btn">
              💬 ${meal.comments}
            </button>
          </div>
          <button class="btn btn-outline" style="padding: 0.4rem 0.8rem; font-size: 0.85rem;" onclick="openMealModal(${meal.id})">More Info</button>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

// Global functions for inline onclick handlers
window.toggleLike = function(btn, currentLikes) {
  if(!currentUser) {
    alert("Please log in to like meals!");
    return;
  }
  const isLiked = btn.classList.contains('liked');
  const span = btn.querySelector('span');
  if(isLiked) {
    btn.classList.remove('liked');
    span.textContent = currentLikes;
  } else {
    btn.classList.add('liked');
    span.textContent = currentLikes + 1;
  }
}

window.openMealModal = function(id) {
  const meal = meals.find(m => m.id === id);
  if(!meal) return;
  
  const modal = document.getElementById('meal-modal');
  const modalBody = document.getElementById('modal-body');
  
  modalBody.innerHTML = `
    <h2>${meal.name}</h2>
    <p style="color: var(--text-secondary); margin-bottom: 1rem;">Uploaded by ${meal.author} • ${meal.price}</p>
    <img src="${meal.image}" alt="${meal.name}">
    
    <div style="margin-bottom: 1.5rem;">
      <h4 style="margin-bottom: 0.5rem; color: var(--text-primary);">Ingredients</h4>
      <p style="color: var(--text-secondary); line-height: 1.6;">${meal.ingredients}</p>
    </div>

    <div>
      <h4 style="margin-bottom: 0.5rem; color: var(--text-primary);">Cooking Instructions</h4>
      <p style="color: var(--text-secondary); line-height: 1.6;">${meal.instructions}</p>
    </div>
  `;
  
  modal.style.display = 'flex';
}

// Initialization Handler Supplement
document.addEventListener('DOMContentLoaded', () => {
  // Check auth & protect routes
  const isUploadPage = window.location.pathname.includes('upload.html');
  checkAuth(isUploadPage); 

  // Setup sub-components
  setupAuthPage();
  renderLeaderboard();
  renderMealLeaderboard();
  setupUploadPage();
  
  // Dashboard UI
  initCarousel();
  renderMeals();

  // Modal Setup
  const modal = document.getElementById('meal-modal');
  const closeBtn = document.getElementById('modal-close');
  if(closeBtn && modal) {
    closeBtn.addEventListener('click', () => {
      modal.style.display = 'none';
    });
    // Close on overlay click
    modal.addEventListener('click', (e) => {
      if(e.target === modal) modal.style.display = 'none';
    });
  }
});
