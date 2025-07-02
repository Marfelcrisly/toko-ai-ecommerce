// script.js

document.addEventListener('DOMContentLoaded', function() {
    // ---- Fungsionalitas Keranjang Belanja ----
    const cartIcon = document.getElementById('cartIcon');
    const cartModal = document.getElementById('cartModal');
    const closeCartModalButton = document.getElementById('closeCartModal');
    const cartItemsContainer = document.getElementById('cartItemsContainer');
    const cartTotalPriceSpan = document.getElementById('cartTotalPrice');
    const cartCountSpan = document.querySelector('.cart-count');
    const emptyCartMessage = document.getElementById('emptyCartMessage');
    const checkoutButton = document.getElementById('checkoutButton');

    let cart = []; // Array untuk menyimpan item di keranjang

    // Fungsi untuk memuat keranjang dari localStorage (jika ada)
    function loadCartFromStorage() {
        console.log("loadCartFromStorage: Attempting to load cart...");
        const storedCart = localStorage.getItem('shoppingCart');
        if (storedCart) {
            try {
                cart = JSON.parse(storedCart);
                console.log("loadCartFromStorage: Cart loaded successfully:", cart);
            } catch (e) {
                console.error("loadCartFromStorage: Error parsing stored cart:", e);
                cart = [];
            }
        } else {
            cart = [];
            console.log("loadCartFromStorage: No cart found in localStorage. Cart initialized as empty.");
        }
    }

    // Fungsi untuk menyimpan keranjang ke localStorage
    function saveCartToStorage() {
        try {
            localStorage.setItem('shoppingCart', JSON.stringify(cart));
            console.log("saveCartToStorage: Cart saved:", cart);
        } catch (e) {
            console.error("saveCartToStorage: Error saving cart:", e);
        }
    }

    // Fungsi untuk menghapus keranjang dari localStorage
    function clearCartStorage() {
        localStorage.removeItem('shoppingCart');
        cart = []; // Kosongkan array keranjang di memori
        console.log("clearCartStorage: Cart cleared.");
        updateCartDisplay(); // Perbarui tampilan keranjang
    }

    // Fungsi untuk memperbarui tampilan keranjang
    function updateCartDisplay() {
        cartItemsContainer.innerHTML = ''; // Bersihkan konten keranjang yang lama
        let totalItems = 0;
        let totalPrice = 0;

        if (cart.length === 0) {
            emptyCartMessage.style.display = 'block'; // Tampilkan pesan keranjang kosong
            // Pastikan checkoutButton ada sebelum mencoba mengaksesnya
            if (checkoutButton) checkoutButton.disabled = true; // Nonaktifkan tombol checkout
        } else {
            emptyCartMessage.style.display = 'none'; // Sembunyikan pesan keranjang kosong
            if (checkoutButton) checkoutButton.disabled = false; // Aktifkan tombol checkout
            cart.forEach(item => {
                const cartItemElement = document.createElement('div');
                cartItemElement.classList.add('cart-item');
                // Format harga untuk tampilan
                const formattedPrice = item.price.toLocaleString('id-ID');
                const formattedItemTotal = (item.price * item.quantity).toLocaleString('id-ID');

                cartItemElement.innerHTML = `
                    <img src="https://placehold.co/80x80/e0e0e0/505050?text=${item.name.replace(/ /g, '+')}" alt="${item.name}" class="cart-item-image">
                    <div class="cart-item-details">
                        <h4>${item.name}</h4>
                        <p>Harga: Rp ${formattedPrice}</p>
                        <p>Subtotal: Rp ${formattedItemTotal}</p>
                    </div>
                    <div class="cart-item-actions">
                        <input type="number" min="1" value="${item.quantity}" class="item-quantity" data-product-id="${item.id}">
                        <button class="remove-item-button" data-product-id="${item.id}">Hapus</button>
                    </div>
                `;
                cartItemsContainer.appendChild(cartItemElement);

                totalItems += item.quantity;
                totalPrice += item.price * item.quantity;
            });
        }

        cartCountSpan.textContent = totalItems;
        cartTotalPriceSpan.textContent = `Rp ${totalPrice.toLocaleString('id-ID')}`;

        document.querySelectorAll('.item-quantity').forEach(input => {
            input.onchange = function() {
                const productId = parseInt(this.dataset.productId);
                const newQuantity = parseInt(this.value);
                updateItemQuantity(productId, newQuantity);
            };
        });

        document.querySelectorAll('.remove-item-button').forEach(button => {
            button.onclick = function() {
                const productId = parseInt(this.dataset.productId);
                removeItemFromCart(productId);
            };
        });

        saveCartToStorage(); // Simpan keranjang setiap kali ada perubahan
    }

    // Fungsi untuk menambah item ke keranjang
    function addItemToCart(id, name, price) {
        const existingItem = cart.find(item => item.id === id);
        if (existingItem) {
            existingItem.quantity++;
        } else {
            cart.push({ id, name, price, quantity: 1 });
        }
        updateCartDisplay();
    }

    // Fungsi untuk memperbarui kuantitas item
    function updateItemQuantity(id, quantity) {
        const itemIndex = cart.findIndex(item => item.id === id);
        if (itemIndex > -1) {
            if (quantity > 0) {
                cart[itemIndex].quantity = quantity;
            } else {
                cart.splice(itemIndex, 1); // Hapus jika kuantitas 0
            }
        }
        updateCartDisplay();
    }

    // Fungsi untuk menghapus item dari keranjang
    function removeItemFromCart(id) {
        cart = cart.filter(item => item.id !== id);
        updateCartDisplay();
    }

    // Event listener untuk tombol "Tambah ke Keranjang"
    document.querySelectorAll('.add-to-cart-button').forEach(button => {
        button.addEventListener('click', function(event) {
            event.preventDefault(); // Mencegah navigasi jika berada di dalam <a>
            const productId = parseInt(this.dataset.productId);
            const productName = this.dataset.productName;
            const productPrice = parseFloat(this.dataset.productPrice);
            addItemToCart(productId, productName, productPrice);
            cartModal.classList.add('active'); // Tampilkan modal setelah menambah
        });
    });

    // Buka modal keranjang saat ikon keranjang diklik
    if (cartIcon && cartModal && closeCartModalButton) { // Periksa keberadaan elemen
        cartIcon.addEventListener('click', function() {
            cartModal.classList.add('active');
            updateCartDisplay(); // Pastikan keranjang diperbarui saat dibuka
        });

        // Tutup modal keranjang saat tombol 'x' diklik
        closeCartModalButton.addEventListener('click', function() {
            cartModal.classList.remove('active');
        });

        // Tutup modal keranjang saat mengklik di luar area konten modal
        window.addEventListener('click', function(event) {
            if (event.target === cartModal) {
                cartModal.classList.remove('active');
            }
        });
    }

    // ---- Fungsionalitas Checkout ----
    // Pastikan checkoutButton ada sebelum menambahkan event listener
    if (checkoutButton) {
        checkoutButton.addEventListener('click', function() {
            if (cart.length > 0) {
                saveCartToStorage(); // Pastikan disimpan sebelum navigasi
                console.log("Main Checkout Button: Redirecting to checkout with cart:", cart); // Debugging
                window.location.href = '/checkout';
            } else {
                alert('Keranjang Anda kosong. Tambahkan produk terlebih dahulu.');
            }
        });
    }


    // ---- Fungsionalitas di halaman Checkout (khusus untuk checkout.html) ----
    const checkoutForm = document.getElementById('checkoutForm');
    const checkoutOrderItemsContainer = document.getElementById('checkoutOrderItems');
    const checkoutTotalPriceSpan = document.getElementById('checkoutTotalPrice');
    const orderItemsInput = document.getElementById('orderItems'); // Hidden input

    // Hanya jalankan kode ini jika berada di halaman checkout DAN elemen form ada
    if (window.location.pathname === '/checkout' && checkoutForm && checkoutOrderItemsContainer && checkoutTotalPriceSpan && orderItemsInput) {
        console.log("Checkout Page: Initializing checkout page.");
        loadCartFromStorage(); // Muat keranjang saat masuk halaman checkout

        if (cart.length > 0) {
            checkoutOrderItemsContainer.innerHTML = ''; // Bersihkan konten
            let totalCheckoutPrice = 0;
            cart.forEach(item => {
                const itemDiv = document.createElement('div');
                itemDiv.innerHTML = `
                    <p>${item.name} x ${item.quantity} = Rp ${(item.price * item.quantity).toLocaleString('id-ID')}</p>
                `;
                checkoutOrderItemsContainer.appendChild(itemDiv);
                totalCheckoutPrice += item.price * item.quantity;
            });
            checkoutTotalPriceSpan.textContent = `Rp ${totalCheckoutPrice.toLocaleString('id-ID')}`;
            
            // **PENTING:** Set hidden input value di sini juga saat halaman dimuat
            // Ini agar nilai defaultnya sudah ada meskipun user langsung submit tanpa interaksi
            orderItemsInput.value = JSON.stringify(cart);
            console.log("Checkout Page: Initial orderItemsInput set to:", orderItemsInput.value);

            // Set data keranjang ke hidden input saat form disubmit (double check)
            checkoutForm.addEventListener('submit', function() {
                orderItemsInput.value = JSON.stringify(cart);
                console.log("Checkout Form Submit: Keranjang dikirimkan:", orderItemsInput.value); // Debugging
            });

        } else {
            checkoutOrderItemsContainer.innerHTML = '<p>Keranjang Anda kosong. Silakan kembali ke beranda untuk berbelanja.</p>';
            checkoutTotalPriceSpan.textContent = 'Rp 0';
            // Nonaktifkan tombol submit jika keranjang kosong
            const submitButton = checkoutForm.querySelector('.checkout-submit-button');
            if (submitButton) {
                submitButton.disabled = true;
                console.log("Checkout Page: Submit button disabled as cart is empty.");
            }
        }
    }

    // ---- Fungsionalitas di halaman Konfirmasi Pesanan (khusus untuk order_confirmation.html) ----
    // Hanya jalankan kode ini jika berada di halaman konfirmasi
    if (window.location.pathname.startsWith('/order_confirmation')) {
        console.log("Order Confirmation Page: Initializing.");
        clearCartStorage(); // Kosongkan keranjang setelah pesanan dikonfirmasi
    }


    // ---- Fungsionalitas Chatbot (tetap ada) ----
    const chatbotToggleButton = document.getElementById('chatbotToggle');
    const chatbotWindow = document.getElementById('chatbotWindow');
    const closeChatbotButton = document.getElementById('closeChatbot');
    const chatbotBody = document.getElementById('chatbotBody');
    const chatbotInput = document.getElementById('chatbotInput');
    const chatbotSendButton = document.getElementById('chatbotSend');

    // Tampilkan/Sembunyikan jendela chatbot
    if (chatbotToggleButton && chatbotWindow && closeChatbotButton && chatbotBody && chatbotInput && chatbotSendButton) {
        chatbotToggleButton.addEventListener('click', function() {
            chatbotWindow.classList.toggle('active');
            if (chatbotWindow.classList.contains('active')) {
                chatbotInput.focus(); // Fokuskan input saat jendela terbuka
            }
        });

        closeChatbotButton.addEventListener('click', function() {
            chatbotWindow.classList.remove('active');
        });

        // Kirim pesan saat tombol diklik atau Enter ditekan
        chatbotSendButton.addEventListener('click', sendMessage);
        chatbotInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                sendMessage();
            }
        });
    }

    function sendMessage() {
        const userMessage = chatbotInput.value.trim();
        if (userMessage === '') return;

        displayMessage(userMessage, 'user');
        chatbotInput.value = ''; // Kosongkan input

        // Dapatkan product_id dari URL jika berada di halaman detail produk
        let productId = null;
        const pathParts = window.location.pathname.split('/');
        // Cek apakah URL-nya '/product/ID_PRODUK'
        if (pathParts.length >= 3 && pathParts[1] === 'product' && !isNaN(parseInt(pathParts[2]))) {
            productId = parseInt(pathParts[2]);
        }

        const requestBody = { message: userMessage };
        if (productId !== null) {
            requestBody.product_id = productId;
        }

        // Kirim pesan ke backend Flask
        fetch('/ask_ai', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody) // Gunakan requestBody yang sudah ada product_id
        })
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            displayMessage(data.response, 'ai');
        })
        .catch(error => {
            console.error('Error:', error);
            displayMessage(`Maaf, saya tidak bisa terhubung dengan asisten AI saat ini. Detail: ${error.message}`, 'ai');
        });
    }

    function displayMessage(message, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('chatbot-message', sender);
        messageDiv.textContent = message;
        chatbotBody.appendChild(messageDiv);
        // Gulir ke bawah secara otomatis
        chatbotBody.scrollTop = chatbotBody.scrollHeight;
    }

    // Pesan sambutan awal dari AI (hanya jika elemen chatbot ada)
    if (chatbotBody) {
        displayMessage("Halo! Ada yang bisa saya bantu terkait produk di Toko AI ini?", 'ai');
    }
    

    // Inisialisasi awal tampilan keranjang hanya jika elemen keranjang ada
    if (cartItemsContainer && cartTotalPriceSpan && cartCountSpan && emptyCartMessage && checkoutButton) {
        loadCartFromStorage(); // Muat keranjang saat DOMContentLoaded
        updateCartDisplay();
    }
});
