FOODSEG103_CLASSES = [
    "candy", "egg_tart", "french_fries", "chocolate", "biscuit", "popcorn",
    "pudding", "ice_cream", "cheese_butter", "cake", "wine", "milkshake",
    "coffee", "juice", "milk", "tea", "almond", "red_beans", "cashew",
    "dried_cranberries", "soy", "walnut", "peanut", "egg", "apple", "date",
    "apricot", "avocado", "banana", "strawberry", "cherry", "blueberry",
    "raspberry", "mango", "olives", "peach", "lemon", "pear", "fig",
    "pineapple", "grape", "kiwi", "melon", "orange", "watermelon", "steak",
    "pork", "chicken_duck", "sausage", "fried_meat", "lamb", "sauce", "crab",
    "fish", "shellfish", "shrimp", "soup", "bread", "corn", "hamburg",
    "pizza", "hanamaki_baozi", "wonton_dumplings", "pasta", "noodles", "rice",
    "pie", "tofu", "eggplant", "potato", "garlic", "cauliflower", "tomato",
    "kelp", "seaweed", "spring_onion", "rape", "ginger", "okra", "lettuce",
    "pumpkin", "cucumber", "white_radish", "carrot", "asparagus",
    "bamboo_shoots", "broccoli", "celery_stick", "cilantro_mint", "snow_peas",
    "cabbage", "bean_sprouts", "onion", "pepper", "green_beans",
    "french_beans", "king_oyster_mushroom", "shiitake", "enoki_mushroom",
    "oyster_mushroom", "white_button_mushroom", "salad", "other_ingredients"
]

FOODSEG103_CLASS_TO_IDX = {name: idx for idx, name in enumerate(FOODSEG103_CLASSES)}
NUM_CLASSES = len(FOODSEG103_CLASSES)
