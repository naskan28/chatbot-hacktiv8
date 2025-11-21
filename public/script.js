const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const nameForm = document.getElementById('name-form');
const nameInput = document.getElementById('name-input');
const conversation = [];
let userName = '';

const AVATARS = {
    user: 'https://img.icons8.com/ios-glyphs/90/user-male-circle.png',
    bot: 'https://img.icons8.com/plasticine/100/bot.png'
};

function appendMessage(sender, content, options = {}) {
  const { isHTML = false, name = null } = options;
  const messageWrapper = document.createElement('div');
  messageWrapper.classList.add('message', sender);

  const avatar = document.createElement('img');
  avatar.classList.add('avatar');
  avatar.src = AVATARS[sender];
  avatar.alt = sender + ' avatar';

  const messageContent = document.createElement('div');
  messageContent.classList.add('message-content');

  const bubble = document.createElement('div');
  bubble.classList.add('bubble');
  if (isHTML) {
    bubble.innerHTML = content;
  } else {
    bubble.textContent = content;
  }

  const timestamp = document.createElement('div');
  timestamp.classList.add('timestamp');
  if (name) {
    timestamp.textContent = name + ' • ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    timestamp.classList.add('user-name');
  } else {
    timestamp.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  messageContent.appendChild(bubble);
  messageContent.appendChild(timestamp);
  messageWrapper.appendChild(avatar);
  messageWrapper.appendChild(messageContent);
  chatBox.appendChild(messageWrapper);
  // Scroll to the bottom of the chat box to show the latest message
  chatBox.scrollTop = chatBox.scrollHeight;
  return bubble; // Return the bubble itself for content updates
}

/**
 * Merender teks Markdown sederhana menjadi HTML.
 * Fungsi ini menangani:
 * - Teks tebal (**bold**)
 * - Daftar (dimulai dengan * atau -)
 * - Baris baru
 * @param {string} text - Teks Markdown untuk dirender.
 * @returns {string} - String HTML yang sudah diformat.
 */
function renderMarkdown(text) {
    // Mengganti baris baru dengan tag <br> untuk menjaga pemformatan paragraf
    let html = text.replace(/\n/g, '<br>');

    // Mengubah **text** menjadi <strong>text</strong> (tebal)
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Mengubah daftar (list) menjadi tag <ul> dan <li>
    // Mencari blok yang dimulai dengan * atau -
    html = html.replace(/((?:<br>|^)\s*[\*\-]\s.*(?:<br>[\*\-]\s.*)*)/g, (match) => {
        // Menghapus <br> di awal jika ada
        const cleanMatch = match.replace(/^(<br>)+/, '');
        const listItems = cleanMatch.split(/<br>/).map(item => 
            item.trim().substring(2).trim()
        );
        return '<ul>' + listItems.map(item => `<li>${item}</li>`).join('') + '</ul>';
    });

    return html;
}


// Fungsi yang dijalankan saat halaman dimuat
window.addEventListener('load', () => {
    appendMessage('bot', 'Halo! Sebelum kita mulai, boleh saya tahu nama Anda?');
});

// Event listener untuk form nama
nameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    if (!name) return;

    userName = name;
    // Menambahkan pesan ke histori seolah-olah user memperkenalkan diri
    // Ini akan memberi konteks pada AI tentang nama user
    conversation.push({ role: 'user', text: `Halo, nama saya ${userName}.` });

    // Menampilkan pesan sambutan dari bot
    const welcomeMessage = `Tentu, senang bertemu dengan Anda, **${userName}**! Ada yang bisa saya bantu hari ini?`;
    appendMessage('bot', renderMarkdown(welcomeMessage), { isHTML: true });
    conversation.push({ role: 'model', text: welcomeMessage });

    // Sembunyikan form nama dan tampilkan form chat utama
    nameForm.classList.add('hidden');
    form.classList.remove('hidden');
    input.focus(); // Fokuskan ke input chat
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // 1. Add user's message to the chat box
  appendMessage('user', userMessage, { name: userName });
  conversation.push({ role: 'user', text: userMessage });
  input.value = '';

  // 2. Show a temporary "Thinking..." bot message
  const thinkingAnimation = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
  const thinkingMessage = appendMessage('bot', thinkingAnimation, { isHTML: true });

  try {
    // 3. Send the user's message to the backend API
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ conversation }),
    });

    if (!response.ok) {
      // 4b. If an error occurs, show an error message
      thinkingMessage.textContent = 'Failed to get response from server.';
      return;
    }

    const data = await response.json();

    // 4a. When the response arrives, replace the "Thinking..." message
    if (data && data.result) {
      // Render respons sebagai HTML jika mengandung format Markdown
      thinkingMessage.innerHTML = renderMarkdown(data.result);
      // Tambahkan kembali kelas 'bot' yang mungkin terhapus saat innerHTML diubah
      thinkingMessage.classList.add('bubble');
      conversation.push({ role: 'model', text: data.result });
    } else {
      // Handle cases where the response is ok but there's no result
      thinkingMessage.textContent = 'Sorry, no response was received.';
    }
  } catch (error) {
    console.error('Error fetching chat response:', error);
    // 4b. If an error occurs, show an error message
    thinkingMessage.textContent = 'Failed to get response from server.';
  }
});
