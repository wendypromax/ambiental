import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Configuración de multer para subida de imágenes
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${uuidv4()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

// Cargar datos
const loadData = (filename) => {
  try {
    const dataPath = path.join(__dirname, 'data', `${filename}.json`);
    if (fs.existsSync(dataPath)) {
      return JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    }
    return [];
  } catch (error) {
    return [];
  }
};

const saveData = (filename, data) => {
  try {
    const dataDir = path.join(__dirname, 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const dataPath = path.join(dataDir, `${filename}.json`);
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving data:', error);
    return false;
  }
};

// Simulación de IA
const simulateAIResponse = (description, problemType) => {
  const responses = {
    noise: {
      solutions: [
        "Reportar a las autoridades locales de control de ruido",
        "Hablar con los responsables de la fuente de ruido",
        "Instalar materiales aislantes en su vivienda",
        "Usar protección auditiva cuando sea necesario"
      ],
      advice: "El ruido excesivo puede afectar la salud auditiva y el bienestar general. Considere medir los niveles de ruido con una aplicación especializada."
    },
    trash: {
      solutions: [
        "Organizar una jornada de limpieza comunitaria",
        "Contactar al servicio de recolección de basura local",
        "Implementar un sistema de separación de residuos",
        "Educar a la comunidad sobre manejo adecuado de desechos"
      ],
      advice: "La acumulación de basura puede generar problemas de salud pública y contaminación ambiental. La separación en origen es clave para el reciclaje."
    },
    smoke: {
      solutions: [
        "Reportar a las autoridades ambientales",
        "Identificar la fuente de humo y dialogar con los responsables",
        "Usar purificadores de aire en interiores",
        "Mantener ventanas cerradas cuando la calidad del aire sea mala"
      ],
      advice: "La exposición prolongada al humo puede causar problemas respiratorios. Considere usar mascarilla en áreas con alta contaminación del aire."
    },
    water: {
      solutions: [
        "Reportar a la autoridad de aguas local",
        "Tomar muestras para análisis de calidad",
        "Evitar el consumo directo del agua afectada",
        "Promover prácticas de conservación de agua en la comunidad"
      ],
      advice: "La contaminación del agua representa un riesgo significativo para la salud. Siempre hierva o filtre el agua de fuentes no confiables."
    }
  };

  const defaultResponse = {
    solutions: [
      "Documentar el problema con fotos y descripciones detalladas",
      "Contactar a las autoridades ambientales locales",
      "Movilizar a la comunidad para acción colectiva",
      "Buscar apoyo de organizaciones ambientales"
    ],
    advice: "Su reporte es importante para crear conciencia sobre problemas ambientales. Continúe monitoreando la situación y documentando cambios."
  };

  const response = responses[problemType] || defaultResponse;
  
  return {
    id: uuidv4(),
    timestamp: new Date().toISOString(),
    analysis: `He analizado su reporte sobre "${description}". Este es un problema de ${problemType || 'contaminación ambiental'} que requiere atención inmediata.`,
    solutions: response.solutions,
    additionalAdvice: response.advice,
    urgency: problemType === 'water' ? 'Alta' : 'Media'
  };
};

// Rutas de la API

// Obtener todos los usuarios
app.get('/api/users', (req, res) => {
  const users = loadData('users');
  res.json(users);
});

// Registrar usuario
app.post('/api/register', (req, res) => {
  const { email, password, name } = req.body;
  const users = loadData('users');
  
  // Verificar si el usuario ya existe
  if (users.find(user => user.email === email)) {
    return res.status(400).json({ error: 'El usuario ya existe' });
  }
  
  const newUser = {
    id: uuidv4(),
    email,
    password, // En producción, esto debería estar encriptado
    name,
    createdAt: new Date().toISOString()
  };
  
  users.push(newUser);
  
  if (saveData('users', users)) {
    res.json({ 
      success: true, 
      user: { id: newUser.id, email: newUser.email, name: newUser.name } 
    });
  } else {
    res.status(500).json({ error: 'Error al guardar el usuario' });
  }
});

// Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const users = loadData('users');
  
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    res.json({ 
      success: true, 
      user: { id: user.id, email: user.email, name: user.name } 
    });
  } else {
    res.status(401).json({ error: 'Credenciales incorrectas' });
  }
});

// Obtener reportes de un usuario
app.get('/api/reports/:userId', (req, res) => {
  const { userId } = req.params;
  const reports = loadData('reports');
  const userReports = reports.filter(report => report.userId === userId);
  res.json(userReports);
});

// Crear reporte
app.post('/api/reports', upload.single('image'), (req, res) => {
  const { userId, type, description, location } = req.body;
  const image = req.file ? `/uploads/${req.file.filename}` : null;
  
  const reports = loadData('reports');
  
  const newReport = {
    id: uuidv4(),
    userId,
    type,
    description,
    location,
    image,
    status: 'pendiente',
    createdAt: new Date().toISOString(),
    aiResponse: simulateAIResponse(description, type)
  };
  
  reports.push(newReport);
  
  if (saveData('reports', reports)) {
    res.json({ success: true, report: newReport });
  } else {
    res.status(500).json({ error: 'Error al guardar el reporte' });
  }
});

// Consultar al asistente IA
app.post('/api/assistant', (req, res) => {
  const { message, context } = req.body;
  
  // Simulación de respuesta de IA
  setTimeout(() => {
    const responses = [
      "Para reducir la contaminación del agua, puede implementar sistemas de recolección de agua de lluvia y evitar verter productos químicos en desagües.",
      "El manejo adecuado de residuos incluye separación en origen, compostaje de orgánicos y reciclaje de materiales como plástico, vidrio y papel.",
      "Para combatir la contaminación del aire, considere usar transporte público, bicicleta o vehículos eléctricos, y plantar árboles en su comunidad.",
      "Puede reducir su huella de carbono consumiendo productos locales, disminuyendo el consumo de energía y apoyando energías renovables.",
      "Para problemas de ruido, puede instalar ventanas con doble acristalamiento, usar materiales absorbentes de sonido y reportar fuentes excesivas de ruido a las autoridades."
    ];
    
    const randomResponse = responses[Math.floor(Math.random() * responses.length)];
    
    res.json({
      response: randomResponse,
      timestamp: new Date().toISOString(),
      suggestions: [
        "¿Cómo puedo reciclar correctamente?",
        "Consejos para ahorrar agua",
        "Cómo reportar contaminación del aire"
      ]
    });
  }, 1000);
});

app.listen(PORT, () => {
  console.log(`Servidor backend ejecutándose en http://localhost:${PORT}`);
});