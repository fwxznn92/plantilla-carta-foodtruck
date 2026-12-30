/* ==========================================================
   datos-prueba.js — Modelo "1 fila = 1 precio".
   Columnas: id, categoria, nombre, opcion, precio, estado,
             descripcion, etiqueta, imagen_url
   ========================================================== */
const DATOS_PRUEBA = [
  // --- Completos ---
  { id: 1, categoria: "Completos", nombre: "Italiano", opcion: "Normal", precio: 2500, estado: "Disponible", descripcion: "Vienesa, tomate, palta, mayo casera.", etiqueta: "", imagen_url: "" },
  { id: 2, categoria: "Completos", nombre: "Italiano", opcion: "XL", precio: 4300, estado: "Agotado", descripcion: "Vienesa, tomate, palta, mayo casera.", etiqueta: "", imagen_url: "" },
  { id: 3, categoria: "Completos", nombre: "Dinámico", opcion: "Normal", precio: 3500, estado: "Disponible", descripcion: "Vienesa, tomate, palta, chucrut, salsa americana, mayo casera.", etiqueta: "", imagen_url: "" },
  { id: 4, categoria: "Completos", nombre: "Dinámico", opcion: "XL", precio: 4600, estado: "Disponible", descripcion: "Vienesa, tomate, palta, chucrut, salsa americana, mayo casera.", etiqueta: "", imagen_url: "" },
  { id: 5, categoria: "Completos", nombre: "Intenso", opcion: "Normal", precio: 3700, estado: "Disponible", descripcion: "Vienesa, guacamole, mayo casera, tocino crispy.", etiqueta: "", imagen_url: "" },
  { id: 6, categoria: "Completos", nombre: "Intenso", opcion: "XL", precio: 5500, estado: "Disponible", descripcion: "Vienesa, guacamole, mayo casera, tocino crispy.", etiqueta: "", imagen_url: "" },

  // --- Ases ---
  { id: 7, categoria: "Ases", nombre: "Rueda Loca", opcion: "Vacuno", precio: 5000, estado: "Disponible", descripcion: "Carne a elección (vacuno o lomito), cebolla caramelizada, champiñón salteado, mayonesa casera, topping tocino crispy.", etiqueta: "", imagen_url: "" },
  { id: 8, categoria: "Ases", nombre: "Rueda Loca", opcion: "Lomito", precio: 4500, estado: "Disponible", descripcion: "Carne a elección (vacuno o lomito), cebolla caramelizada, champiñón salteado, mayonesa casera, topping tocino crispy.", etiqueta: "", imagen_url: "" },

  // --- Churrascos y Lomitos ---
  { id: 9, categoria: "Churrascos y Lomitos", nombre: "Chacarero", opcion: "Churrasco", precio: 5700, estado: "Disponible", descripcion: "Poroto verde, tomate, ají verde, mayonesa casera.", etiqueta: "", imagen_url: "" },
  { id: 10, categoria: "Churrascos y Lomitos", nombre: "Chacarero", opcion: "Lomito", precio: 5200, estado: "Disponible", descripcion: "Poroto verde, tomate, ají verde, mayonesa casera.", etiqueta: "", imagen_url: "" },

  // --- Mechada ---
  { id: 11, categoria: "Mechada", nombre: "Mecha Brutal", opcion: "", precio: 7000, estado: "Disponible", descripcion: "Carne mechada, mozzarella, champiñón salteado, aro de cebolla, salsa spicy.", etiqueta: "", imagen_url: "" },

  // --- Smash Burger ---
  { id: 12, categoria: "Smash Burger", nombre: "La Texana", opcion: "", precio: 9000, estado: "Disponible", descripcion: "Doble smash, lechuga, salsa BigMac, cheddar, cebolla caramelizada, pepinillo, tomate, alioli.", etiqueta: "100% Casero", imagen_url: "" },

  // --- Papas Fritas ---
  { id: 13, categoria: "Papas Fritas", nombre: "Chorrillana Para 2", opcion: "", precio: 7500, estado: "Disponible", descripcion: "Carne vacuno y lomito, chorizo, cebolla caramelizada, huevo frito.", etiqueta: "Para 2", imagen_url: "" },
  { id: 14, categoria: "Papas Fritas", nombre: "Salchipapa", opcion: "", precio: 3500, estado: "Agotado", descripcion: "Papas fritas con vienesa.", etiqueta: "", imagen_url: "" },

  // --- Empanadas ---
  { id: 15, categoria: "Empanadas", nombre: "Pochoclo", opcion: "", precio: 2500, estado: "Disponible", descripcion: "Pollo, queso, choclo.", etiqueta: "", imagen_url: "" },

  // --- Quesadillas ---
  { id: 16, categoria: "Quesadillas", nombre: "Quesadilla Pollo", opcion: "", precio: 6000, estado: "Disponible", descripcion: "Masa de rapiditas, queso, choclo, pollo, orégano, acompañado de salsa de cilantro.", etiqueta: "", imagen_url: "" },

  // --- Hand Rolls ---
  { id: 17, categoria: "Hand Rolls", nombre: "Hand Roll Camarón, Queso, Cebollín", opcion: "", precio: 2800, estado: "Disponible", descripcion: "", etiqueta: "", imagen_url: "" }
];

