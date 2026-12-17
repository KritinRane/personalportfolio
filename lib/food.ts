export type Dish = {
  id: string;
  name: string;
  // Store real photos in public/food and use a path such as /food/pasta.jpg.
  image: string;
  alt: string;
  date?: string;
  note?: string;
};

export const dishes: Dish[] = [
  {
    "id": "chicken-rice-meal-prep",
    "name": "Mexican Chicken Rice with Broccolini",
    "image": "/food/chicken-rice-meal-prep.png",
    "alt": "Mexican Chicken Rice with Broccolini"
  },
  {
    "id": "pasta-in-progress",
    "name": "Marry Me Pasta",
    "image": "/food/pasta-in-progress.png",
    "alt": "Marry Me Pasta"
  },
  {
    "id": "chicken-rice-potatoes",
    "name": "Chicken, Rice, Potatoes",
    "image": "/food/chicken-rice-potatoes.png",
    "alt": "Chicken, Rice, Potatoes"
  },
  {
    "id": "chicken-rice-greens",
    "name": "Chicken, Rice, Stir-Fried Broccolini and Mushrooms",
    "image": "/food/chicken-rice-greens.png",
    "alt": "Chicken, Rice, Stir-Fried Broccolini and Mushrooms"
  },
  {
    "id": "pasta-bread-potatoes",
    "name": "Pasta with chicken meatballs, sourdough, and baked chicken on the side.",
    "image": "/food/pasta-bread-potatoes.png",
    "alt": "Pasta with chicken meatballs, sourdough, and baked chicken on the side."
  },
  {
    "id": "toasted-sandwich-wedges",
    "name": "Toasted Chicken Sandwich with Peppers, Pepper Jack Cheese, Chutney, and Potato Wedges",
    "image": "/food/toasted-sandwich-wedges.png",
    "alt": "Toasted Chicken Sandwich with Peppers, Pepper Jack Cheese, Chutney, and Potato Wedges"
  },
  {
    "id": "burger-chips",
    "name": "Chicken Burger with lettuce, chips (in the burger as well for crunch points), hot sauce, and ranch. On the side: chips and buffalo dip (don’t judge).",
    "image": "/food/burger-chips.png",
    "alt": "Chicken Burger with lettuce, chips (in the burger as well for crunch points), hot sauce, and ranch. On the side: chips and buffalo dip (don’t judge)."
  },
  {
    "id": "noodles-eggs",
    "name": "Buldak with eggs",
    "image": "/food/noodles-eggs.png",
    "alt": "Buldak with eggs"
  },
  {
    "id": "veggie-cheese-scramble",
    "name": "Veggie Egg Scramble with cut-up broccolini and ground turkey.",
    "image": "/food/veggie-cheese-scramble.png",
    "alt": "Veggie Egg Scramble with cut-up broccolini and ground turkey."
  },
  {
    "id": "chicken-rice",
    "name": "Chicken Meal Prep with chicken and shrimp.",
    "image": "/food/chicken-rice.png",
    "alt": "Chicken Meal Prep with chicken and shrimp."
  }
];
