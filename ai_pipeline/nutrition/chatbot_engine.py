"""
Chatbot Engine
==============
Rule-based nutrition chatbot with context-aware responses.
Answers questions about meals, calories, BMI, nutrition facts.
Uses actual user data from the database.
"""

import re
from datetime import date


FOOD_FACTS = {
    "idli":       "Idli is a steamed rice cake with about 58 kcal per 100g. 1 idli (40g) ≈ 23 kcal. Low in fat and easy to digest.",
    "dosa":       "Dosa is a fermented crepe with about 168 kcal per 100g. 1 plain dosa (100g) ≈ 168 kcal.",
    "biryani":    "Biryani has about 150 kcal per 100g. A typical serving (250g) ≈ 375 kcal.",
    "rice":       "Cooked white rice has about 130 kcal per 100g. 1 bowl (150g) ≈ 195 kcal.",
    "roti":       "1 roti (60g) ≈ 107 kcal. Provides carbohydrates, protein and some fiber.",
    "chapati":    "1 chapati (60g) ≈ 107 kcal. Similar to roti, a good source of complex carbs.",
    "dal":        "Dal has about 116 kcal per 100g. 1 bowl (150g) ≈ 174 kcal. Excellent source of plant protein and fiber.",
    "samosa":     "1 samosa (80g) ≈ 210 kcal. High in carbohydrates and fat due to deep frying.",
    "pizza":      "Pizza has about 266 kcal per 100g. 1 slice (100g) ≈ 266 kcal.",
    "burger":     "A burger has about 295 kcal per 100g. 1 standard burger (180g) ≈ 530 kcal.",
    "egg":        "1 boiled egg (60g) ≈ 93 kcal with 7.8g protein. Excellent protein source.",
    "banana":     "1 medium banana (120g) ≈ 107 kcal. Rich in potassium and natural sugars.",
    "apple":      "1 medium apple (150g) ≈ 78 kcal. Good source of fiber and vitamin C.",
    "chicken":    "Chicken has about 239 kcal per 100g. 1 piece (100g) ≈ 239 kcal. Excellent lean protein.",
    "vada":       "1 vada (80g) ≈ 208 kcal. Made from urad dal, deep fried.",
    "upma":       "Upma has about 130 kcal per 100g. 1 bowl (150g) ≈ 195 kcal.",
    "paratha":    "1 paratha (80g) ≈ 240 kcal. Higher in fat than roti due to oil/ghee.",
    "paneer":     "Paneer has about 265 kcal per 100g. Rich in protein (18g/100g) and calcium.",
    "curd":       "Curd has about 61 kcal per 100g. Good source of probiotics and calcium.",
    "poori":      "1 poori (50g) ≈ 168 kcal. Deep fried, higher in calories than roti.",
    "sambar":     "Sambar has about 116 kcal per 100g. Nutritious, rich in protein and fiber.",
    "oats":       "Oats have about 389 kcal per 100g dry. 1 bowl cooked (250g) ≈ 150 kcal. High in fiber.",
    "milk":       "Full-fat milk has about 61 kcal per 100ml. 1 glass (250ml) ≈ 152 kcal.",
    "bread":      "1 slice of white bread (30g) ≈ 80 kcal. Whole wheat bread is higher in fiber.",
    "sandwich":   "1 sandwich (150g) ≈ 250–350 kcal depending on filling.",
    "poha":       "Poha has about 130 kcal per 100g. 1 plate (150g) ≈ 195 kcal. Light and nutritious.",
    "pongal":     "Pongal has about 150 kcal per 100g. 1 bowl (200g) ≈ 300 kcal. Good protein from dal.",
    "rajma":      "Rajma has about 127 kcal per 100g cooked. Rich in protein (8.7g/100g) and fiber.",
    "chole":      "Chole has about 164 kcal per 100g. Good source of protein (8.9g/100g) and fiber.",
    "fish":       "Fish has about 200 kcal per 100g. Excellent lean protein and omega-3 fatty acids.",
    "idly":       "1 idly (40g) ≈ 23 kcal. Steamed, low fat, easy to digest.",
}

SERVING_SIZES = {
    "idli":  {"1 piece": 40, "1 idli": 40, "2 idlis": 80, "3 idlis": 120, "4 idlis": 160, "plate": 160},
    "idly":  {"1 piece": 40, "1 idly": 40, "2 idlys": 80, "3 idlys": 120},
    "dosa":  {"1 dosa": 100, "1 piece": 100, "plain dosa": 100, "masala dosa": 150},
    "roti":  {"1 roti": 60, "1 chapati": 60, "2 rotis": 120, "3 rotis": 180},
    "chapati": {"1 chapati": 60, "2 chapatis": 120, "3 chapatis": 180},
    "rice":  {"1 bowl": 150, "1 cup": 150, "half bowl": 75, "small bowl": 100, "large bowl": 250},
    "biryani": {"1 plate": 250, "1 bowl": 200, "half plate": 125},
    "dal":   {"1 bowl": 150, "1 cup": 150, "half bowl": 75},
    "samosa": {"1 samosa": 80, "2 samosas": 160},
    "egg":   {"1 egg": 60, "2 eggs": 120, "boiled egg": 60},
    "banana": {"1 banana": 120, "1 piece": 120},
    "apple": {"1 apple": 150, "1 piece": 150},
    "paratha": {"1 paratha": 80, "2 parathas": 160},
    "poori": {"1 poori": 50, "2 pooris": 100, "3 pooris": 150},
    "vada":  {"1 vada": 80, "2 vadas": 160},
    "upma":  {"1 bowl": 150, "1 plate": 200},
    "chicken": {"1 piece": 100, "1 bowl": 150, "half plate": 150},
    "pizza": {"1 slice": 100, "2 slices": 200},
    "burger": {"1 burger": 180},
    "sandwich": {"1 sandwich": 150},
    "poha":  {"1 plate": 150, "1 bowl": 150},
    "oats":  {"1 bowl": 250, "1 cup": 250},
    "milk":  {"1 glass": 250, "1 cup": 250},
    "paneer": {"100g": 100, "50g": 50, "1 piece": 50},
    "rajma": {"1 bowl": 150, "1 cup": 150},
    "chole": {"1 bowl": 150, "1 plate": 200},
    "fish":  {"1 piece": 100, "1 fillet": 150},
}


def parse_quantity(text: str) -> tuple:
    """Extract food name and quantity from natural language. Returns (food_name, mass_g)."""
    text = text.lower().strip()

    # Match "N grams of food"
    m = re.search(r"(\d+)\s*g(?:rams?)?\s+(?:of\s+)?(\w+(?:\s+\w+)?)", text)
    if m:
        qty_g = int(m.group(1))
        food = m.group(2).strip()
        for food_key in SERVING_SIZES:
            if food_key in food or food in food_key:
                return food_key, qty_g
        return food, qty_g

    # Match "N unit food" patterns
    patterns = [
        r"(\d+)\s*(idlis?|idlys?|dosas?|rotis?|chapatis?|parathas?|pooris?|vadas?|samosas?|eggs?|bananas?|apples?|slices?|burgers?|sandwichs?|pieces?)",
        r"(\d+)\s*(bowl|bowls|cup|cups|plate|plates|glass|glasses)\s+(?:of\s+)?(\w+(?:\s+\w+)?)",
    ]
    for pattern in patterns:
        m = re.search(pattern, text)
        if m:
            groups = m.groups()
            qty = int(groups[0])
            unit = groups[1]
            food_hint = groups[2] if len(groups) > 2 else unit

            for food_key, sizes in SERVING_SIZES.items():
                if food_key in text:
                    single_key = f"1 {food_key}"
                    single = sizes.get(single_key) or sizes.get("1 piece") or 100
                    return food_key, single * qty

    return None, None


def answer_nutrition_question(question: str, user_data: dict = None) -> str:
    """
    Generate a chatbot response for a nutrition question.
    user_data keys: today_calories, today_protein, today_carbs, today_fat,
                    meal_count, tdee, bmi, bmi_category, username
    """
    q = question.lower().strip()
    ud = user_data or {}

    # ── Today's calories ──────────────────────────────────────────────────────
    if any(w in q for w in ["today", "ate today", "consumed today", "eaten today", "intake today", "so far"]):
        if any(w in q for w in ["calorie", "kcal", "how much", "how many", "total"]):
            cal = ud.get("today_calories", 0)
            tdee = ud.get("tdee")
            meals = ud.get("meal_count", 0)
            resp = f"Your recorded meals today contain approximately {round(cal)} kcal"
            if meals:
                resp += f" across {meals} meal{'s' if meals != 1 else ''}"
            resp += "."
            if tdee:
                remaining = round(tdee - cal)
                if remaining > 0:
                    resp += f"\n\nYour estimated daily requirement is {round(tdee)} kcal, so you have about {remaining} kcal remaining today."
                else:
                    resp += f"\n\nYou have reached or exceeded your estimated daily requirement of {round(tdee)} kcal."
            elif cal == 0:
                resp = "No meals have been recorded today yet. Use the Food Scanner or Manual Entry to log your meals."
            return resp

        if "protein" in q:
            p = ud.get("today_protein", 0)
            return f"Your recorded meals today contain approximately {round(p)}g of protein."

        if "carb" in q:
            c = ud.get("today_carbs", 0)
            return f"Your recorded meals today contain approximately {round(c)}g of carbohydrates."

        if "fat" in q:
            f_ = ud.get("today_fat", 0)
            return f"Your recorded meals today contain approximately {round(f_)}g of fat."

        if any(w in q for w in ["eat", "meal", "food", "what", "log"]):
            cal = ud.get("today_calories", 0)
            meals = ud.get("meal_count", 0)
            if cal > 0:
                return f"You have recorded {meals} meal{'s' if meals != 1 else ''} today totalling {round(cal)} kcal. Check your Dashboard or History for details."
            return "No meals have been recorded today yet. Use the Food Scanner or Manual Entry to log your meals."

    # ── BMI ───────────────────────────────────────────────────────────────────
    if "bmi" in q:
        bmi = ud.get("bmi")
        cat = ud.get("bmi_category", "")
        if bmi:
            resp = f"Your BMI is {round(bmi, 1)}, which is classified as '{cat}'."
            if cat == "Underweight":
                resp += "\n\nConsider increasing your calorie intake with nutritious foods like nuts, dairy, legumes, and whole grains."
            elif cat == "Normal weight":
                resp += "\n\nYou are in a healthy weight range. Keep maintaining a balanced diet with vegetables, proteins, and whole grains."
            elif cat == "Overweight":
                resp += "\n\nConsider a balanced diet with moderate calorie reduction. Focus on high-fiber foods like vegetables, legumes, and whole grains."
            elif "Obese" in cat:
                resp += "\n\nPlease consider consulting a healthcare professional or registered dietitian for personalised guidance."
            return resp
        return "Your BMI has not been calculated yet. Please go to the BMI & Health page and enter your height and weight."

    # ── Calorie requirement / TDEE ────────────────────────────────────────────
    if any(w in q for w in ["daily requirement", "calorie need", "how many calories should", "tdee", "energy requirement", "calorie goal", "daily calorie", "how much should i eat"]):
        tdee = ud.get("tdee")
        if tdee:
            return (
                f"Your estimated daily energy requirement (TDEE) is approximately {round(tdee)} kcal per day.\n\n"
                "This is calculated using the Mifflin-St Jeor formula based on your height, weight, age, gender and activity level."
            )
        return "Please set up your profile on the BMI & Health page with your height, weight, age and activity level to calculate your daily calorie requirement."

    # ── Specific food calorie questions ───────────────────────────────────────
    for food_key, fact in FOOD_FACTS.items():
        if food_key in q and any(w in q for w in ["calorie", "kcal", "how many", "nutrition", "how much", "contain"]):
            return fact

    # ── Serving size / quantity questions ─────────────────────────────────────
    food_name, mass = parse_quantity(q)
    if food_name and mass:
        try:
            from ai_pipeline.nutrition.nutrition_engine import calculate_nutrition
            nut = calculate_nutrition(food_name, mass)
            if nut.get("nutrition_available"):
                return (
                    f"{mass}g of {food_name.replace('_', ' ')} contains approximately:\n"
                    f"• Calories: {round(nut['calories_kcal'])} kcal\n"
                    f"• Protein: {round(nut['protein_g'])}g\n"
                    f"• Carbs: {round(nut['carbs_g'])}g\n"
                    f"• Fat: {round(nut['fat_g'])}g"
                )
        except Exception:
            pass

    # ── Healthy food suggestions ───────────────────────────────────────────────
    if any(w in q for w in ["healthy breakfast", "good breakfast", "breakfast option", "what to eat for breakfast"]):
        return (
            "Healthy breakfast options:\n\n"
            "• Idli with sambar — low calorie (~150 kcal for 3 idlis), high protein\n"
            "• Upma — fiber-rich, ~195 kcal per bowl\n"
            "• Poha — light and nutritious, ~195 kcal per plate\n"
            "• Oats with milk — high fiber, ~300 kcal per bowl\n"
            "• Dosa with chutney — good carbohydrates, ~168 kcal per dosa\n"
            "• Pongal — protein + carbs from rice and dal"
        )

    if any(w in q for w in ["healthy lunch", "good lunch", "lunch option", "what to eat for lunch"]):
        return (
            "Balanced lunch options:\n\n"
            "• Rice + dal + vegetables — complete protein, ~450 kcal\n"
            "• 2 rotis + sabzi + curd — balanced macros, ~400 kcal\n"
            "• Rajma rice — high protein and fiber, ~500 kcal\n"
            "• Chole with roti — protein-rich, ~450 kcal\n"
            "• Biryani with raita — moderate calories, ~400 kcal per serving"
        )

    if any(w in q for w in ["healthy dinner", "good dinner", "dinner option", "what to eat for dinner"]):
        return (
            "Light dinner options:\n\n"
            "• 2 rotis + dal + salad — light and balanced, ~350 kcal\n"
            "• Khichdi — easy to digest, ~300 kcal per bowl\n"
            "• Vegetable soup + roti — low calorie, ~250 kcal\n"
            "• Grilled chicken/fish + vegetables — high protein, ~350 kcal\n"
            "• Curd rice — probiotic-rich, ~300 kcal per bowl"
        )

    if any(w in q for w in ["snack", "healthy snack", "evening snack"]):
        return (
            "Healthy snack options:\n\n"
            "• Handful of almonds/walnuts — ~170 kcal, healthy fats\n"
            "• Fruit (apple, banana, guava) — ~80–110 kcal\n"
            "• Sprouts chaat — high protein, ~100 kcal\n"
            "• Roasted chana — protein-rich, ~120 kcal per handful\n"
            "• Curd with fruit — probiotic + vitamins, ~150 kcal"
        )

    if any(w in q for w in ["lose weight", "weight loss", "reduce weight", "lose fat"]):
        return (
            "For weight management:\n\n"
            "• Eat within your TDEE (check your energy profile)\n"
            "• Include protein in every meal — dal, eggs, chicken, paneer\n"
            "• Choose whole grains over refined (brown rice, multigrain roti)\n"
            "• Fill half your plate with vegetables\n"
            "• Avoid sugary drinks and fried snacks\n"
            "• Stay hydrated — drink 2–3 litres of water daily\n"
            "• Be physically active — aim for 30 min walk daily\n\n"
            "Please consult a healthcare professional for personalised advice."
        )

    if any(w in q for w in ["gain weight", "weight gain", "increase weight", "underweight"]):
        return (
            "For healthy weight gain:\n\n"
            "• Eat calorie-dense nutritious foods: nuts, dairy, legumes\n"
            "• Add full-fat milk, paneer, ghee to your diet\n"
            "• Eat 5–6 small meals per day\n"
            "• Include protein: eggs, chicken, dal, rajma, chole\n"
            "• Add banana + peanut butter as a snack\n"
            "• Do strength training to build muscle\n\n"
            "Please consult a healthcare professional for personalised advice."
        )

    if any(w in q for w in ["protein food", "high protein", "protein source", "protein rich"]):
        return (
            "Good protein sources:\n\n"
            "• Dal — 7.6g per 100g\n"
            "• Paneer — 18.3g per 100g\n"
            "• Eggs — 13g per 100g (1 egg ≈ 7.8g)\n"
            "• Chicken — 27g per 100g\n"
            "• Fish — 20g per 100g\n"
            "• Curd — 3.5g per 100g\n"
            "• Rajma — 8.7g per 100g\n"
            "• Chole — 8.9g per 100g\n"
            "• Soya chunks — 52g per 100g (dry)\n\n"
            "Include at least one protein source in each meal."
        )

    if any(w in q for w in ["fiber", "fibre", "digestion", "constipation"]):
        return (
            "High-fiber foods for better digestion:\n\n"
            "• Vegetables: spinach, broccoli, carrots, beans\n"
            "• Fruits: apple, pear, guava, banana\n"
            "• Legumes: dal, rajma, chole, moong\n"
            "• Whole grains: oats, brown rice, ragi, jowar\n"
            "• Flaxseeds and chia seeds\n\n"
            "Aim for at least 25g of fiber per day. Drink plenty of water."
        )

    if any(w in q for w in ["diabetes", "diabetic", "blood sugar", "sugar"]):
        return (
            "For blood sugar management, prefer:\n\n"
            "• Low-GI foods: oats, barley, legumes, most vegetables\n"
            "• Whole grains over refined: brown rice, multigrain roti\n"
            "• Avoid: white rice in large portions, maida, sugary drinks, sweets\n"
            "• Include: bitter gourd (karela), fenugreek (methi), cinnamon\n\n"
            "Please consult a doctor or registered dietitian for personalised diabetes management."
        )

    # ── App usage ─────────────────────────────────────────────────────────────
    if any(w in q for w in ["how to use", "how do i", "how to scan", "how to log", "how to track"]):
        return (
            "How to use NutriVision AI:\n\n"
            "1. Set up your profile on the BMI & Health page (height, weight, age, activity)\n"
            "2. Use the Food Scanner to upload a meal photo for automatic AI analysis\n"
            "3. Use Manual Entry to log food without a photo\n"
            "4. View your daily summary on the Dashboard\n"
            "5. Check Analytics for weekly and monthly trends\n"
            "6. Visit Recommendations for BMI-based food advice"
        )

    if any(w in q for w in ["what can you", "what do you", "help me", "what is this", "capabilities"]):
        return (
            "I'm your AI nutrition assistant. I can help with:\n\n"
            "• Food calories — 'How many calories in 3 idlis?'\n"
            "• Daily intake — 'How many calories did I eat today?'\n"
            "• BMI info — 'What is my BMI?'\n"
            "• Calorie needs — 'What is my daily calorie requirement?'\n"
            "• Healthy food choices — 'What are healthy breakfast options?'\n"
            "• Weight management tips\n"
            "• App usage guidance"
        )

    if any(w in q for w in ["hello", "hi ", "hey", "good morning", "good evening", "namaste"]):
        name = ud.get("username", "")
        return f"Hello{', ' + name if name else ''}! I'm your AI nutrition assistant. How can I help you today? You can ask me about your calories, BMI, food nutrition, or healthy eating tips."

    if any(w in q for w in ["thank", "thanks", "thank you"]):
        return "You're welcome! Feel free to ask me anything about your nutrition, meals, or health goals. 😊"

    # ── Default ───────────────────────────────────────────────────────────────
    return (
        "I can help with nutrition questions, meal tracking and dietary guidance.\n\n"
        "Try asking:\n"
        "• 'How many calories did I eat today?'\n"
        "• 'What is my BMI?'\n"
        "• 'How many calories are in 2 idlis?'\n"
        "• 'What are healthy breakfast options?'\n"
        "• 'How much protein did I eat today?'"
    )
