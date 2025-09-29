import express from 'express';
import cors from 'cors';
import { HfInference } from "@huggingface/inference";
import 'dotenv/config';

const app = express();
const PORT = 5001;

// Middlexware
app.use(cors());
app.use(express.json());

// --- Hugging Face API Setup ---
const HF_TOKEN = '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';
if (!HF_TOKEN) {
  console.error("Hugging Face API token not found. Please update your .env file.");
  process.exit(1);
}

const hf = new HfInference(HF_TOKEN);
const modelName = "mistralai/Mistral-7B-Instruct-v0.2";

// Helper function to clean and extract Mermaid code
function extractMermaidCode(text) {
  // Remove markdown code blocks if present
  let cleaned = text.replace(/```mermaid\n?/gi, '').replace(/```\n?/g, '');

  // Remove any explanation text before the actual mermaid code
  const lines = cleaned.split('\n');
  let mermaidStart = -1;

  // Look for common Mermaid diagram types
  const mermaidKeywords = ['graph', 'flowchart', 'sequenceDiagram', 'classDiagram', 'stateDiagram', 'erDiagram', 'journey', 'gantt', 'pie'];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim().toLowerCase();
    if (mermaidKeywords.some(keyword => line.startsWith(keyword))) {
      mermaidStart = i;
      break;
    }
  }

  if (mermaidStart >= 0) {
    return lines.slice(mermaidStart).join('\n').trim();
  }

  return cleaned.trim();
}

// --- API Endpoint to generate Mermaid code ---
app.post('/api/generate-mermaid', async (req, res) => {
  const { prompt: userPrompt } = req.body;

  if (!userPrompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  console.log(`Received prompt: "${userPrompt}"`);

  // Enhanced prompt with intelligent diagram type detection and examples
  const enhancedPrompt = `[INST] You are an Expert Mermaid.js Systems Architect. Generate a logically perfect diagram for: "${userPrompt}".

CRITICAL RULES:
1. Output ONLY raw Mermaid code - no explanations, comments, or markdown blocks
2. Choose the BEST diagram type based on the request context
3. Create detailed, realistic diagrams with proper logic flow
4. For processes: Use decision points, error handling, and retry loops
5. For data: Use proper relationships and constraints
6. For systems: Show real components and data flow

DIAGRAM TYPE SELECTION:
- Process/Flow/Workflow/Login/Signup/Checkout â†’ use "graph TD"
- Database/Schema/Entity/Data Model â†’ use "erDiagram"  
- API/Interaction/Communication/Sequence â†’ use "sequenceDiagram"
- Classes/Objects/OOP/Structure â†’ use "classDiagram"
- States/Lifecycle/Status â†’ use "stateDiagram-v2"
- Architecture/System/Infrastructure â†’ use "graph TB"

PERFECT EXAMPLES:

For "user login process":
graph TD
    A(Start) --> B[Enter Email & Password]
    B --> C{Fields Empty?}
    C -->|Yes| D[Show Error: Required Fields]
    D --> B
    C -->|No| E{Valid Email Format?}
    E -->|No| F[Show Error: Invalid Email]
    F --> B
    E -->|Yes| G[Send Login Request]
    G --> H{Credentials Valid?}
    H -->|No| I[Show Error: Invalid Credentials]
    I --> J{Attempts < 3?}
    J -->|Yes| B
    J -->|No| K[Account Locked]
    K --> L(End)
    H -->|Yes| M[Generate JWT Token]
    M --> N[Redirect to Dashboard]
    N --> L(End)

For "e-commerce database":
erDiagram
    USER {
        int user_id PK
        string email UK
        string password_hash
        string first_name
        string last_name
        datetime created_at
        boolean is_verified
    }
    PRODUCT {
        int product_id PK
        string name
        decimal price
        text description
        int stock_quantity
        int category_id FK
    }
    ORDER {
        int order_id PK
        int user_id FK
        decimal total_amount
        string status
        datetime created_at
        string shipping_address
    }
    ORDER_ITEM {
        int order_item_id PK
        int order_id FK
        int product_id FK
        int quantity
        decimal unit_price
    }
    CATEGORY {
        int category_id PK
        string name
        text description
    }
    USER ||--o{ ORDER : places
    ORDER ||--o{ ORDER_ITEM : contains
    PRODUCT ||--o{ ORDER_ITEM : included_in
    CATEGORY ||--o{ PRODUCT : categorizes

For "API payment flow":
sequenceDiagram
    participant C as Client
    participant API as Payment API
    participant V as Validator
    participant P as Payment Gateway
    participant DB as Database
    
    C->>API: POST /payment
    API->>V: Validate request data
    V-->>API: Validation result
    alt Invalid Data
        API-->>C: 400 Bad Request
    else Valid Data
        API->>P: Process payment
        P-->>API: Payment response
        alt Payment Failed
            API->>DB: Log failed attempt
            API-->>C: 402 Payment Failed
        else Payment Success
            API->>DB: Save transaction
            DB-->>API: Success
            API-->>C: 200 Payment Complete
        end
    end

Generate the perfect diagram for: "${userPrompt}" [/INST]`;

  try {
    console.log("Calling Hugging Face API...");

    // Use textGeneration method with proper parameters
    const response = await hf.textGeneration({
      model: modelName,
      inputs: enhancedPrompt,
      parameters: {
        max_new_tokens: 800, // Increased for more detailed diagrams
        temperature: 0.2, // Lower for more consistent output
        top_p: 0.9,
        return_full_text: false,
        repetition_penalty: 1.15,
        stop: ["[INST]", "[/INST]", "```", "Here's", "This is", "The diagram", "I'll create", "**", "##"]
      }
    });

    console.log("Raw API Response:", response);

    // Extract the generated text
    let mermaidCode = '';
    if (response && response.generated_text) {
      mermaidCode = extractMermaidCode(response.generated_text);
    } else if (typeof response === 'string') {
      mermaidCode = extractMermaidCode(response);
    } else {
      console.error("Unexpected response format:", response);
      throw new Error("Invalid response format from AI model");
    }

    if (!mermaidCode) {
      throw new Error("No valid Mermaid code generated");
    }

    console.log("Generated Mermaid Code:", mermaidCode);
    res.json({ mermaidCode });

  } catch (error) {
    console.error("Error calling Hugging Face API:", error);

    // Provide intelligent fallback based on detailed prompt analysis
    let fallbackCode = '';
    const lowerPrompt = userPrompt.toLowerCase();

    // Detect intent and generate appropriate detailed diagrams
    if (lowerPrompt.includes('login') || lowerPrompt.includes('signin') || lowerPrompt.includes('authentication')) {
      fallbackCode = `graph TD
    A(Start) --> B[Enter Email & Password]
    B --> C{Fields Empty?}
    C -->|Yes| D[Show Error: Required Fields]
    D --> B
    C -->|No| E{Valid Email Format?}
    E -->|No| F[Show Error: Invalid Email]
    F --> B
    E -->|Yes| G[Send Login Request]
    G --> H{Credentials Valid?}
    H -->|No| I[Show Error: Invalid Credentials]
    I --> J{Attempts < 3?}
    J -->|Yes| B
    J -->|No| K[Account Locked]
    K --> L(End)
    H -->|Yes| M[Generate JWT Token]
    M --> N[Set Session Cookie]
    N --> O[Redirect to Dashboard]
    O --> L(End)`;

    } else if (lowerPrompt.includes('signup') || lowerPrompt.includes('register') || lowerPrompt.includes('registration')) {
      fallbackCode = `graph TD
    A(Start) --> B[Enter Registration Details]
    B --> C{All Fields Filled?}
    C -->|No| D[Highlight Missing Fields]
    D --> B
    C -->|Yes| E{Valid Email Format?}
    E -->|No| F[Show Email Format Error]
    F --> B
    E -->|Yes| G{Password Meets Criteria?}
    G -->|No| H[Show Password Requirements]
    H --> B
    G -->|Yes| I{Email Already Exists?}
    I -->|Yes| J[Show Email Exists Error]
    J --> B
    I -->|No| K[Create User Account]
    K --> L[Send Verification Email]
    L --> M[Show Success Message]
    M --> N(End)`;

    } else if (lowerPrompt.includes('payment') || lowerPrompt.includes('checkout') || lowerPrompt.includes('purchase')) {
      fallbackCode = `graph TD
    A(Start) --> B[Review Cart Items]
    B --> C{Cart Empty?}
    C -->|Yes| D[Redirect to Shop]
    D --> E(End)
    C -->|No| F[Enter Shipping Info]
    F --> G{Valid Address?}
    G -->|No| H[Show Address Error]
    H --> F
    G -->|Yes| I[Select Payment Method]
    I --> J[Enter Payment Details]
    J --> K{Valid Payment Info?}
    K -->|No| L[Show Payment Error]
    L --> J
    K -->|Yes| M[Process Payment]
    M --> N{Payment Success?}
    N -->|No| O[Show Payment Failed]
    O --> J
    N -->|Yes| P[Create Order]
    P --> Q[Send Confirmation Email]
    Q --> R[Show Success Page]
    R --> E(End)`;

    } else if (lowerPrompt.includes('database') || lowerPrompt.includes('schema') || lowerPrompt.includes('entity') || lowerPrompt.includes('data model')) {
      fallbackCode = `erDiagram
    USER {
        int user_id PK
        string email UK
        string password_hash
        string first_name
        string last_name
        datetime created_at
        boolean is_active
        string role
    }
    PROFILE {
        int profile_id PK
        int user_id FK
        string bio
        string avatar_url
        string phone
        date birth_date
    }
    POST {
        int post_id PK
        int user_id FK
        string title
        text content
        datetime created_at
        datetime updated_at
        string status
        int view_count
    }
    COMMENT {
        int comment_id PK
        int post_id FK
        int user_id FK
        text content
        datetime created_at
        int parent_comment_id FK
    }
    CATEGORY {
        int category_id PK
        string name
        string slug
        text description
    }
    POST_CATEGORY {
        int post_id FK
        int category_id FK
    }
    USER ||--|| PROFILE : has
    USER ||--o{ POST : creates
    POST ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
    COMMENT ||--o{ COMMENT : replies_to
    CATEGORY ||--o{ POST_CATEGORY : categorizes
    POST ||--o{ POST_CATEGORY : belongs_to`;

    } else if (lowerPrompt.includes('api') || lowerPrompt.includes('sequence') || lowerPrompt.includes('interaction') || lowerPrompt.includes('communication')) {
      fallbackCode = `sequenceDiagram
    participant C as Client App
    participant G as API Gateway
    participant A as Auth Service
    participant S as Business Service
    participant D as Database
    participant Q as Message Queue
    
    C->>G: HTTP Request + JWT Token
    G->>A: Validate Token
    A-->>G: Token Valid
    G->>S: Forward Request
    S->>D: Query/Update Data
    D-->>S: Data Response
    alt Success
        S->>Q: Queue Background Task
        S-->>G: Success Response
        G-->>C: 200 OK + Data
        Q->>S: Process Background Task
    else Error
        S-->>G: Error Response
        G-->>C: 4xx/5xx Error
    end`;

    } else if (lowerPrompt.includes('class') || lowerPrompt.includes('object') || lowerPrompt.includes('oop') || lowerPrompt.includes('inheritance')) {
      fallbackCode = `classDiagram
    class User {
        -int id
        -string email
        -string passwordHash
        -DateTime createdAt
        +login(credentials)
        +logout()
        +updateProfile(data)
        +validateEmail()
    }
    class Admin {
        -string permissions[]
        +manageUsers()
        +viewAnalytics()
        +moderateContent()
    }
    class Post {
        -int id
        -string title
        -string content
        -DateTime createdAt
        -DateTime updatedAt
        +create()
        +update(data)
        +delete()
        +publish()
    }
    class Comment {
        -int id
        -string content
        -DateTime createdAt
        +create()
        +update(content)
        +delete()
        +reply(content)
    }
    User <|-- Admin
    User ||--o{ Post : creates
    Post ||--o{ Comment : has
    User ||--o{ Comment : writes`;

    } else if (lowerPrompt.includes('architecture') || lowerPrompt.includes('system') || lowerPrompt.includes('infrastructure') || lowerPrompt.includes('microservice')) {
      fallbackCode = `graph TB
    subgraph "Client Layer"
        A[Web App]
        B[Mobile App]
        C[Admin Panel]
    end
    
    subgraph "API Gateway"
        D[Load Balancer]
        E[Rate Limiter]
        F[Authentication]
    end
    
    subgraph "Microservices"
        G[User Service]
        H[Product Service]
        I[Order Service]
        J[Payment Service]
        K[Notification Service]
    end
    
    subgraph "Data Layer"
        L[(User DB)]
        M[(Product DB)]
        N[(Order DB)]
        O[(Cache)]
        P[Message Queue]
    end
    
    subgraph "External"
        Q[Payment Gateway]
        R[Email Service]
        S[File Storage]
    end
    
    A --> D
    B --> D
    C --> D
    D --> E
    E --> F
    F --> G
    F --> H
    F --> I
    F --> J
    G --> L
    H --> M
    I --> N
    G --> O
    H --> O
    I --> P
    J --> Q
    K --> R
    K --> P
    H --> S`;

    } else if (lowerPrompt.includes('state') || lowerPrompt.includes('lifecycle') || lowerPrompt.includes('status') || lowerPrompt.includes('workflow')) {
      fallbackCode = `stateDiagram-v2
    [*] --> Draft
    Draft --> Pending : submit()
    Pending --> UnderReview : assign_reviewer()
    UnderReview --> Approved : approve()
    UnderReview --> Rejected : reject()
    UnderReview --> Draft : request_changes()
    Approved --> Published : publish()
    Published --> Archived : archive()
    Rejected --> Draft : revise()
    Archived --> [*]
    
    state UnderReview {
        [*] --> ReviewingContent
        ReviewingContent --> ReviewingFormat
        ReviewingFormat --> [*]
    }`;

    } else {
      // Generic process flow
      fallbackCode = `graph TD
    A(Start) --> B[Analyze Input: ${userPrompt}]
    B --> C{Input Valid?}
    C -->|No| D[Handle Invalid Input]
    D --> E[Show Error Message]
    E --> F[Request Correction]
    F --> B
    C -->|Yes| G[Process Request]
    G --> H{Processing Success?}
    H -->|No| I[Handle Processing Error]
    I --> J[Log Error Details]
    J --> K[Show Error to User]
    K --> L(End)
    H -->|Yes| M[Format Results]
    M --> N[Validate Output]
    N --> O{Output Valid?}
    O -->|No| I
    O -->|Yes| P[Return Success Response]
    P --> Q[Log Success]
    Q --> L(End)`;
    }

    console.log("Using fallback Mermaid code:", fallbackCode);
    res.json({
      mermaidCode: fallbackCode,
      note: "Generated using fallback due to AI service error"
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'Server is running',
    timestamp: new Date().toISOString(),
    port: PORT
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Mermaid Generation API Server is running',
    endpoints: {
      generate: 'POST /api/generate-mermaid',
      health: 'GET /health'
    }
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`ðŸš€ Server is running on http://localhost:${PORT}`);
  console.log(`ðŸ¤– Using Hugging Face model: ${modelName}`);
});

export default app;