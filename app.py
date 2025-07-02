# app.py

import os
from dotenv import load_dotenv
from flask import Flask, render_template, request, jsonify, redirect, url_for, session, flash
import google.generativeai as genai
import requests
import json

# Muat (load) API key dari file .env
load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# Konfigurasi Gemini API
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)
    gemini_model = genai.GenerativeModel('gemini-1.5-flash-latest')
else:
    print("WARNING: GEMINI_API_KEY not found in .env. AI chatbot will not function.")
    gemini_model = None


# Inisialisasi aplikasi Flask
app = Flask(__name__)
app.secret_key = 'supersecretkey_ecommerce_ai' # Ganti dengan kunci rahasia yang lebih kuat di produksi

# Data produk sederhana (simulasi database)
PRODUCTS = [
    {"id": 1, "name": "Sepatu Lari X100", "price": 850000, "description": "Sepatu ringan dan nyaman untuk lari jarak jauh. Dilengkapi dengan teknologi bantalan terbaru."},
    {"id": 2, "name": "Kaos Dry-Fit Pro", "price": 150000, "description": "Kaos olahraga yang menyerap keringat, cocok untuk aktivitas intens. Tersedia dalam berbagai warna."},
    {"id": 3, "name": "Smartwatch V9", "price": 1200000, "description": "Jam tangan pintar dengan pelacak detak jantung, GPS, dan notifikasi ponsel. Baterai tahan lama."}
]

# Database pengguna sederhana (untuk simulasi, ini akan hilang setiap kali server restart)
# Di aplikasi nyata, gunakan database seperti SQLite, PostgreSQL, dll.
users = {} # Format: {'email': {'password': 'hashed_password', 'username': '...'}}

@app.route("/")
def index():
    search_query = request.args.get('query', '').lower()
    
    if search_query:
        filtered_products = [
            p for p in PRODUCTS 
            if search_query in p['name'].lower() or search_query in p['description'].lower()
        ]
        products_to_display = filtered_products
    else:
        products_to_display = PRODUCTS

    return render_template("index.html", products=products_to_display, search_query=search_query, logged_in=session.get('logged_in'), session=session)

@app.route("/product/<int:product_id>")
def product_detail(product_id):
    product = next((p for p in PRODUCTS if p["id"] == product_id), None)
    if product:
        return render_template("product_detail.html", product=product, logged_in=session.get('logged_in'), session=session)
    return "Produk tidak ditemukan", 404

@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        username = request.form["username"]
        email = request.form["email"]
        password = request.form["password"]

        if email in users:
            flash("Email ini sudah terdaftar. Silakan login atau gunakan email lain.", "warning")
        else:
            users[email] = {'password': password, 'username': username} # Di produksi: hash password!
            flash("Registrasi berhasil! Silakan login.", "success")
            return redirect(url_for('login'))
    return render_template("register.html")

@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        email = request.form["email"]
        password = request.form["password"]

        user = users.get(email)
        if user and user['password'] == password: # Di produksi: verifikasi hash password
            session['logged_in'] = True
            session['username'] = user['username']
            session['email'] = email
            flash(f"Selamat datang kembali, {user['username']}!", "success")
            return redirect(url_for('index'))
        else:
            flash("Email atau password salah. Silakan coba lagi.", "danger")
    return render_template("login.html")

@app.route("/logout")
def logout():
    session.pop('logged_in', None)
    session.pop('username', None)
    session.pop('email', None)
    flash("Anda telah logout.", "info")
    return redirect(url_for('index'))

@app.route("/profile")
def profile():
    if not session.get('logged_in'):
        flash("Anda perlu login untuk melihat halaman profil.", "danger")
        return redirect(url_for('login'))
    
    return render_template("profile.html", session=session, logged_in=session.get('logged_in'))

@app.route("/about")
def about():
    # Render halaman 'Tentang Kami'
    return render_template("about.html", logged_in=session.get('logged_in'), session=session)

@app.route("/contact")
def contact():
    # Render halaman 'Kontak'
    return render_template("contact.html", logged_in=session.get('logged_in'), session=session)

# Route untuk halaman produk (jika ingin memisahkan dari index)
@app.route("/products")
def products():
    search_query = request.args.get('query', '').lower()
    
    if search_query:
        filtered_products = [
            p for p in PRODUCTS 
            if search_query in p['name'].lower() or search_query in p['description'].lower()
        ]
        products_to_display = filtered_products
    else:
        products_to_display = PRODUCTS
    
    # Render halaman produk dengan daftar produk yang sudah difilter
    return render_template("products.html", products=products_to_display, search_query=search_query, logged_in=session.get('logged_in'), session=session)


@app.route("/checkout", methods=["GET", "POST"])
def checkout():
    if request.method == "POST":
        customer_info = request.form.to_dict()
        order_items_json_string = request.form.get('order_items')
        
        order_items_parsed = []
        final_total_price = 0

        if order_items_json_string:
            try:
                order_items_parsed = json.loads(order_items_json_string)
                for item in order_items_parsed:
                    item_price = item.get('price', 0)
                    item_quantity = item.get('quantity', 0)
                    final_total_price += item_price * item_quantity
            except json.JSONDecodeError as e:
                print(f"Error decoding order_items JSON: {e}")
                return "Terjadi kesalahan pada data pesanan.", 400

        print("Order received:")
        print(f"Customer Info: {customer_info}")
        print(f"Order Items: {order_items_parsed}")
        print(f"Final Total Price: {final_total_price}")

        return render_template("order_confirmation.html", 
                               customer_info=customer_info, 
                               order_items=order_items_parsed,
                               final_total_price=final_total_price,
                               logged_in=session.get('logged_in'), session=session)
    
    return render_template("checkout.html", logged_in=session.get('logged_in'), session=session)


@app.route("/ask_ai", methods=["POST"])
def ask_ai():
    if not gemini_model:
        return jsonify({"response": "Maaf, asisten AI tidak tersedia. Kunci API Gemini tidak ditemukan."})

    data = request.json
    user_message = data.get("message", "")
    product_id = data.get("product_id") 

    product_context = ""
    if product_id:
        product = next((p for p in PRODUCTS if p["id"] == product_id), None)
        if product:
            product_context = (
                f"Pengguna sedang melihat produk: {product['name']}. "
                f"Deskripsi: {product['description']}. "
                f"Harga: Rp {product['price']:,}. "
            )
    else:
        product_context = "Berikut adalah beberapa produk yang tersedia di toko kami:\n"
        for p in PRODUCTS:
            product_context += f"- {p['name']}: {p['description']}\n"
    
    full_prompt = (
        f"Anda adalah asisten e-commerce yang ramah, membantu, dan informatif. "
        f"Gunakan informasi produk yang diberikan untuk menjawab pertanyaan pengguna dengan singkat dan jelas. "
        f"Jika pertanyaan tidak terkait produk atau tidak dapat dijawab dari konteks yang diberikan, "
        f"katakan 'Maaf, saya hanya bisa membantu pertanyaan terkait produk yang tersedia.' "
        f"\n\n--- Konteks Produk ---\n{product_context}"
        f"\n\n--- Pertanyaan Pengguna ---\n{user_message}"
    )

    try:
        response = gemini_model.generate_content(full_prompt)
        ai_response = response.text
        
        if not ai_response.strip():
            ai_response = "Maaf, saya tidak mengerti. Bisakah Anda mengulanginya?"

    except Exception as e:
        ai_response = f"Maaf, terjadi masalah saat menghubungi asisten AI: {e}"
        print(f"Error calling Gemini API: {e}")

    return jsonify({"response": ai_response})

if __name__ == "__main__":
    app.run(debug=True)
