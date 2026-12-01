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
    "name": "Chicken & rice meal prep",
    "image": "/food/chicken-rice-meal-prep.png",
    "alt": "A glass container of chicken and rice with peppers, beans, shredded cheese, and broccolini."
  },
  {
    "id": "pasta-in-progress",
    "name": "Pasta in progress",
    "image": "/food/pasta-in-progress.png",
    "alt": "A pan of sauced pasta being photographed on a phone in the kitchen."
  },
  {
    "id": "chicken-rice-potatoes",
    "name": "Chicken, rice & potatoes",
    "image": "/food/chicken-rice-potatoes.png",
    "alt": "Chicken pieces, white rice with sauce, and potatoes topped with shredded cheese on a white plate."
  },
  {
    "id": "chicken-rice-greens",
    "name": "Chicken, rice & greens",
    "image": "/food/chicken-rice-greens.png",
    "alt": "Sliced chicken over white rice with a white sauce, broccolini, and mushrooms."
  },
  {
    "id": "pasta-bread-potatoes",
    "name": "Pasta, bread & potatoes",
    "image": "/food/pasta-bread-potatoes.png",
    "alt": "Penne in an orange sauce topped with shredded cheese, served with bread and a bowl of roasted potatoes."
  },
  {
    "id": "toasted-sandwich-wedges",
    "name": "Toasted sandwich & wedges",
    "image": "/food/toasted-sandwich-wedges.png",
    "alt": "Two halves of a toasted sandwich with potato wedges on a white plate."
  },
  {
    "id": "burger-chips",
    "name": "Burger & chips",
    "image": "/food/burger-chips.png",
    "alt": "A burger with lettuce on a sesame bun, potato chips, and a side of dip."
  },
  {
    "id": "noodles-eggs",
    "name": "Noodles & eggs",
    "image": "/food/noodles-eggs.png",
    "alt": "Creamy noodles topped with boiled egg quarters in a pan."
  },
  {
    "id": "veggie-cheese-scramble",
    "name": "Veggie & cheese scramble",
    "image": "/food/veggie-cheese-scramble.png",
    "alt": "Scrambled eggs with vegetables and shredded cheese on a white plate."
  },
  {
    "id": "chicken-rice",
    "name": "Chicken & rice",
    "image": "/food/chicken-rice.png",
    "alt": "Chicken pieces beside white rice drizzled with sauce."
  }
];
