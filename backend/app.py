# app.py
from flask import Flask, render_template, request, redirect, url_for, jsonify
from flask_login import LoginManager, login_user, login_required, logout_user, current_user
from models import db, User, EmotionHistory, Recommendation
import cv2
from deepface import DeepFace

app = Flask(__name__)
app.secret_key = 'secretkey'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///database.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

@app.route('/')
def home():
    if current_user.is_authenticated:
        return redirect('/dashboard')
    return redirect('/login')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        if User.query.filter_by(username=username).first():
            return 'Username already exists'
        new_user = User(username=username, password=password)
        db.session.add(new_user)
        db.session.commit()
        return redirect('/login')
    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        user = User.query.filter_by(username=username, password=password).first()
        if user:
            login_user(user)
            return redirect('/dashboard')
        return 'Invalid credentials'
    return render_template('login.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect('/login')

@app.route('/dashboard')
@login_required
def dashboard():
    history = EmotionHistory.query.filter_by(user_id=current_user.id).order_by(EmotionHistory.timestamp.desc()).all()
    latest_emotion = history[0].emotion if history else None
    recommendations = Recommendation.query.filter_by(emotion=latest_emotion).all() if latest_emotion else []
    return render_template('dashboard.html', user=current_user, history=history, recommendations=recommendations)

@app.route('/detect_emotion', methods=['POST'])
@login_required
def detect_emotion():
    cap = cv2.VideoCapture(0)
    ret, frame = cap.read()
    cap.release()
    if not ret:
        return jsonify({'error': 'Camera error'}), 500

    try:
        result = DeepFace.analyze(frame, actions=['emotion'], enforce_detection=False)
        emotion = result[0]['dominant_emotion']
    except Exception as e:
        return jsonify({'error': str(e)}), 500

    entry = EmotionHistory(user_id=current_user.id, emotion=emotion)
    db.session.add(entry)
    db.session.commit()

    return jsonify({'emotion': emotion})

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)
