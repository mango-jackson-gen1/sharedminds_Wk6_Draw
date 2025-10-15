// Import the functions you need from the SDKs you need
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/10.4.0/firebase-analytics.js';
import {
  getDatabase,
  ref,
  set,
  push,
  update,
  onValue,
  onChildAdded,
  onChildChanged,
  onChildRemoved,
} from 'https://www.gstatic.com/firebasejs/10.4.0/firebase-database.js';

let name;
let db;
let app;
let myDBID;
let myKey = null;
let appName = 'authImage';
let allText = {};
let isInteracting = false;
let chatInitialized = false;
let currentJsonResponse = null; // Add this for storing API responses
let currentPenColor = '#4285f4'; // Default pen color

const firebaseConfig = {
  apiKey: 'AIzaSyBJOgqbSXh_pwsMaV_825k84xGAi9TKCfo',
  authDomain: 'sharedminds5-time.firebaseapp.com',
  projectId: 'sharedminds5-time',
  storageBucket: 'sharedminds5-time.firebasestorage.app',
  messagingSenderId: '762057471277',
  appId: '1:762057471277:web:8151e6e2bc1574e3f34fa4',
  measurementId: 'G-8GPZ3PWWGB',
};

init();

function init() {
  console.log('init');
  app = initializeApp(firebaseConfig);
  db = getDatabase();
  const analytics = getAnalytics(app);
  connectToFirebaseAuth();
}

// Create username prompt UI
function createUsernamePrompt() {
  const overlay = document.createElement('div');
  overlay.id = 'username-overlay';
  overlay.style.position = 'fixed';
  overlay.style.top = '0';
  overlay.style.left = '0';
  overlay.style.width = '100%';
  overlay.style.height = '100%';
  overlay.style.background = 'rgba(0, 0, 0, 0.8)';
  overlay.style.display = 'flex';
  overlay.style.justifyContent = 'center';
  overlay.style.alignItems = 'center';
  overlay.style.zIndex = '1000';

  const card = document.createElement('div');
  card.style.background = 'white';
  card.style.padding = '40px';
  card.style.borderRadius = '12px';
  card.style.boxShadow = '0 20px 40px rgba(0, 0, 0, 0.1)';
  card.style.textAlign = 'center';
  card.style.maxWidth = '400px';
  card.style.width = '90%';

  const title = document.createElement('h2');
  title.textContent = 'What should we call you?';
  title.style.color = '#333';
  title.style.marginBottom = '20px';
  title.style.fontSize = '24px';

  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Enter your chat name...';
  input.style.width = '100%';
  input.style.padding = '12px';
  input.style.fontSize = '16px';
  input.style.border = '2px solid #4285f4';
  input.style.borderRadius = '8px';
  input.style.marginBottom = '20px';
  input.style.outline = 'none';

  const button = document.createElement('button');
  button.textContent = 'Join Chat';
  button.style.background = '#4285f4';
  button.style.color = 'white';
  button.style.border = 'none';
  button.style.padding = '12px 24px';
  button.style.fontSize = '16px';
  button.style.borderRadius = '8px';
  button.style.cursor = 'pointer';
  button.style.fontWeight = '500';

  button.addEventListener('click', () => {
    const username = input.value.trim();
    if (username) {
      name = username;
      document.body.removeChild(overlay);
      initChatInterface();
    } else {
      input.style.borderColor = '#ff4757';
      input.placeholder = 'Please enter a name...';
    }
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      button.click();
    }
  });

  card.appendChild(title);
  card.appendChild(input);
  card.appendChild(button);
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  // Focus the input after a short delay
  setTimeout(() => {
    input.focus();
  }, 100);
}

// Add the Replicate API function
async function askWord(word, location) {
  const url = 'https://itp-ima-replicate-proxy.web.app/api/create_n_get';
  //Get Auth Token from: https://itp-ima-replicate-proxy.web.app/
  let authToken = ''; // You'll need to add your auth token here

  // Get the input box element
  const inputBox = document.getElementById('inputBox');
  if (!inputBox) return;

  // Set loading state
  document.body.style.cursor = 'progress';
  inputBox.value = 'Thinking...';
  inputBox.style.backgroundColor = 'pink';
  inputBox.disabled = true;

  const input = {
    top_p: 0.81,
    prompt: word,
    messages: [],
    image_input: [],
    temperature: 1,
    system_prompt:
      "**Instruction:**\n\nWhat did you do yesterday.",
    presence_penalty: 0.28,
    frequency_penalty: 0.95,
    max_completion_tokens: 300,
  };

  const data = {
    model: 'openai/gpt-4.1-nano',
    input: input,
  };
  
  console.log('Making a Fetch Request', data);
  
  const options = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(data),
  };

  try {
    const raw_response = await fetch(url, options);
    const json_response = await raw_response.json();
    console.log('json_response', json_response);

    // Reset loading state
    document.body.style.cursor = 'auto';
    inputBox.value = '';
    inputBox.style.backgroundColor = '';
    inputBox.disabled = false;
    inputBox.focus();

    // Store JSON response
    currentJsonResponse = json_response;
    
    // Extract the AI response and post it as a message
    if (json_response && json_response.output) {
      const aiResponse = Array.isArray(json_response.output) 
        ? json_response.output.join('') 
        : json_response.output;
      
      // Generate random position for the AI message
      const x = Math.random() * (window.innerWidth - 200) + 100;
      const y = Math.random() * (window.innerHeight - 100) + 50;
      
      const data = {
        name: 'AI Assistant',
        email: 'ai@assistant.com',
        uid: 'ai-assistant',
        type: 'text',
        position: { x: x, y: y },
        text: aiResponse,
        timestamp: Date.now()
      };
      
      setInFirebase('messages', data);
    }
    
  } catch (error) {
    console.error('Error calling Replicate API:', error);
    
    // Reset loading state on error
    document.body.style.cursor = 'auto';
    inputBox.value = '';
    inputBox.style.backgroundColor = '';
    inputBox.disabled = false;
    inputBox.focus();
  }
}

// Chat functionality
function initChatInterface() {
  if (chatInitialized) return;
  chatInitialized = true;

  // Create canvas for displaying messages
  const canvas = document.createElement('canvas');
  canvas.setAttribute('id', 'myCanvas');
  canvas.style.position = 'absolute';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.left = '0';
  canvas.style.top = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.zIndex = '1';
  canvas.style.pointerEvents = 'auto'; // Changed: Allow canvas to receive mouse events for drawing
  document.body.appendChild(canvas);

  // COMMENTED OUT: Create moveable input box
  /*
  const inputBox = document.createElement('input');
  inputBox.setAttribute('type', 'text');
  inputBox.setAttribute('id', 'inputBox');
  inputBox.setAttribute('placeholder', 'Enter text here and press Enter');
  inputBox.style.position = 'absolute';
  inputBox.style.left = '50%';
  inputBox.style.top = '50%';
  inputBox.style.transform = 'translate(-50%, -50%)';
  inputBox.style.zIndex = '100';
  inputBox.style.fontSize = '20px';
  inputBox.style.fontFamily = 'Arial';
  inputBox.style.padding = '10px';
  inputBox.style.borderRadius = '8px';
  inputBox.style.border = '2px solid #4285f4';
  inputBox.style.background = 'white';
  inputBox.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
  inputBox.style.outline = 'none';
  document.body.appendChild(inputBox);

  // Focus the input box
  setTimeout(() => {
    inputBox.focus();
  }, 100);

  // Add event listener for Enter key
  inputBox.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && inputBox.value.trim()) {
      const inputValue = inputBox.value.trim();
      
      // Generate random position for the message
      const x = Math.random() * (window.innerWidth - 200) + 100; // Leave some margin
      const y = Math.random() * (window.innerHeight - 100) + 50; // Leave some margin
      
      const data = {
        name: name,
        email: authUser.email, // Fixed: use authUser.email directly
        uid: myDBID, // Add user ID to message data
        type: 'text',
        position: { x: x, y: y },
        text: inputValue,
        timestamp: Date.now()
      };
      
      setInFirebase('messages', data); // Changed from 'texts' to 'messages'
      inputBox.value = ''; // Clear input after sending
    }
  });

  // Mouse interaction for moving input box
  let isDragging = false;
  
  inputBox.addEventListener('mousedown', (event) => {
    isDragging = true;
    inputBox.style.cursor = 'grabbing';
    inputBox.blur(); // Remove focus while dragging
    event.preventDefault();
  });

  document.addEventListener('mousemove', (event) => {
    if (isDragging) {
      inputBox.style.left = event.clientX + 'px';
      inputBox.style.top = event.clientY + 'px';
      inputBox.style.transform = 'translate(-50%, -50%)';
    }
  });

  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      inputBox.style.cursor = 'text';
      // Refocus the input after dragging
      setTimeout(() => {
        inputBox.focus();
      }, 50);
    }
  });
  */

  // NEW: Add drawing functionality
  initDrawing(canvas);

  // Initialize Firebase listeners for chat
  initChatFirebase();
  
  // Update instructions
  document.getElementById('instructions').innerHTML = '<p>Click and drag to draw on the canvas!</p>';
}

// NEW: Drawing functionality
function initDrawing(canvas) {
  const ctx = canvas.getContext('2d');
  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;
  let currentStroke = []; // Store current stroke data

  // Set drawing style
  ctx.strokeStyle = currentPenColor; // Use current pen color
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  function startDrawing(e) {
    isDrawing = true;
    [lastX, lastY] = [e.offsetX, e.offsetY];
    currentStroke = [{ x: lastX, y: lastY }]; // Start new stroke
    
    // Update stroke style with current color
    ctx.strokeStyle = currentPenColor;
  }

  function draw(e) {
    if (!isDrawing) return;
    
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(e.offsetX, e.offsetY);
    ctx.stroke();
    
    // Add point to current stroke
    currentStroke.push({ x: e.offsetX, y: e.offsetY });
    
    [lastX, lastY] = [e.offsetX, e.offsetY];
  }

  function stopDrawing() {
    if (!isDrawing) return;
    isDrawing = false;
    
    // Save the completed stroke to Firebase
    if (currentStroke.length > 1) {
      const strokeData = {
        name: name,
        email: authUser.email,
        uid: myDBID,
        type: 'drawing',
        stroke: currentStroke,
        color: currentPenColor, // Use current pen color
        lineWidth: 3,
        timestamp: Date.now()
      };
      
      setInFirebase('drawings', strokeData);
    }
    currentStroke = [];
  }

  // Add event listeners for drawing
  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stopDrawing);
  canvas.addEventListener('mouseout', stopDrawing);
}

function initChatFirebase() {
  // Listen for messages
  let messagesFolder = 'messages';
  const messagesRef = ref(db, appName + '/' + messagesFolder + '/');
  
  onChildAdded(messagesRef, (data) => {
    allText[data.key] = data.val();
    console.log("Message added:", data.key, data.val());
    drawAll();
  });
  
  onChildChanged(messagesRef, (data) => {
    allText[data.key] = data.val();
    console.log("Message changed:", data.key, data.val());
    drawAll();
  });
  
  onChildRemoved(messagesRef, (data) => {
    console.log("Message removed:", data.key);
    delete allText[data.key];
    drawAll();
  });

  // NEW: Listen for drawings
  let drawingsFolder = 'drawings';
  const drawingsRef = ref(db, appName + '/' + drawingsFolder + '/');
  
  onChildAdded(drawingsRef, (data) => {
    allText[data.key] = data.val(); // Store drawings in same object for now
    console.log("Drawing added:", data.key, data.val());
    drawAll();
  });
  
  onChildChanged(drawingsRef, (data) => {
    allText[data.key] = data.val();
    console.log("Drawing changed:", data.key, data.val());
    drawAll();
  });
  
  onChildRemoved(drawingsRef, (data) => {
    console.log("Drawing removed:", data.key);
    delete allText[data.key];
    drawAll();
  });
}

function setInFirebase(folder, data) {
  // Always create a new message entry, don't reuse keys
  const dbRef = ref(db, appName + '/' + folder + '/');
  const newMessageRef = push(dbRef, data);
  console.log('Message saved to Firebase:', newMessageRef.key, data);
}

function drawAll() {
  const canvas = document.getElementById('myCanvas');
  if (!canvas) return;
  
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  
  // Draw all messages and drawings
  for (const key in allText) {
    const data = allText[key];
    
    if (data.type === 'drawing') {
      // Draw stroke
      if (data.stroke && data.stroke.length > 1) {
        ctx.strokeStyle = data.color || '#4285f4';
        ctx.lineWidth = data.lineWidth || 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        
        ctx.beginPath();
        ctx.moveTo(data.stroke[0].x, data.stroke[0].y);
        
        for (let i = 1; i < data.stroke.length; i++) {
          ctx.lineTo(data.stroke[i].x, data.stroke[i].y);
        }
        
        ctx.stroke();
      }
    } else if (data.type === 'text') {
      // Draw text messages
      let thisName = data.name;
      if (thisName === name) myKey = key;
      
      ctx.font = '18px Arial';
      ctx.fillStyle = thisName === name ? '#4285f4' : '#333';
      
      // Add background for better readability
      const text = thisName + ": " + data.text;
      const metrics = ctx.measureText(text);
      const padding = 8;
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(
        data.position.x - padding, 
        data.position.y - 20 - padding, 
        metrics.width + padding * 2, 
        24 + padding * 2
      );
      
      ctx.fillStyle = thisName === name ? '#4285f4' : '#333';
      ctx.fillText(text, data.position.x, data.position.y);
    }
  }
}

// Authentication functionality
let authUser;
let uiConfig;
let loggedIn = false;

uiConfig = {
  callbacks: {
    signInSuccessWithAuthResult: function (authResult, redirectUrl) {
      authUser = authResult;
      console.log('successfully logged in', authResult.user.email);
      if (loggedIn) location.reload();
      return false;
    },
    uiShown: function () {
      document.getElementById('loader').style.display = 'none';
    },
  },
  signInFlow: 'popup',
  signInOptions: [firebase.auth.GoogleAuthProvider.PROVIDER_ID],
  tosUrl: '<your-tos-url>',
  privacyPolicyUrl: '<your-privacy-policy-url>',
};

function connectToFirebaseAuth() {
  firebase.initializeApp(firebaseConfig);
  firebase.auth().setPersistence(firebase.auth.Auth.Persistence.SESSION);
  firebase.auth().onAuthStateChanged((firebaseAuthUser) => {
    console.log('auth state changed');
    
    if (!firebaseAuthUser) {
      // Show auth overlay
      document.getElementById('auth-overlay').style.display = 'flex';
      document.getElementById('user-profile').style.display = 'none';
      document.getElementById('pen-selector').style.display = 'none';
      console.log('no valid login, sign in again');
      var ui = new firebaseui.auth.AuthUI(firebase.auth());
      ui.start('#firebaseui-auth-container', uiConfig);
    } else {
      // Hide auth overlay and show user profile
      document.getElementById('auth-overlay').style.display = 'none';
      document.getElementById('user-profile').style.display = 'flex';
      document.getElementById('pen-selector').style.display = 'flex';
      
      console.log('we have a user', firebaseAuthUser);
      authUser = firebaseAuthUser; // Fixed: store the user object directly
      myDBID = authUser.uid; // Fixed: use authUser.uid directly
      
      // Update profile display (removed user name display)
      if (authUser.photoURL != null)
        document.getElementById('profile-image').src = authUser.photoURL; // Fixed: use authUser.photoURL directly
      
      // Initialize pen selector
      initPenSelector();
      
      // Show username prompt instead of using window.prompt
      createUsernamePrompt();
    }
  });
}



// NEW: Initialize pen color selector
function initPenSelector() {
  const penOptions = document.querySelectorAll('.pen-option');
  
  // Set first pen as active by default
  penOptions[0].classList.add('active');
  
  penOptions.forEach(option => {
    option.addEventListener('click', () => {
      // Remove active class from all options
      penOptions.forEach(opt => opt.classList.remove('active'));
      
      // Add active class to clicked option
      option.classList.add('active');
      
      // Update current pen color
      currentPenColor = option.getAttribute('data-color');
      
      console.log('Pen color changed to:', currentPenColor);
    });
  });
}

// Sign out functionality
document.getElementById('signOut').addEventListener('click', function () {
  firebase
    .auth()
    .signOut()
    .then(function () {
      console.log('User signed out');
      location.reload();
    })
    .catch(function (error) {
      console.log('Error:', error);
    });
});