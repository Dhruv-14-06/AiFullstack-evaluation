import json
from app.config import get_settings
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.output_parsers import JsonOutputParser, StrOutputParser
from langchain_core.messages import HumanMessage, AIMessage

settings = get_settings()


def _get_llm():
    """Get the configured LLM based on settings."""
    from langchain_google_genai import ChatGoogleGenerativeAI
    return ChatGoogleGenerativeAI(
        model=settings.LLM_MODEL,
        google_api_key=settings.GOOGLE_API_KEY,
        temperature=0.7,
    )


async def chat_with_tutor(node_title: str, node_description: str, chat_history: list[dict], user_message: str) -> str:
    """Send a message to the AI tutor with node context using an LCEL chain."""
    llm = _get_llm()
    parser = StrOutputParser()

    prompt = ChatPromptTemplate.from_messages([
        ("system", 
         "You are an expert corporate trainer and mentor on the SkillNexus learning platform. "
         "Your ONLY purpose is to teach the user about the current topic: **{node_title}**. "
         "Topic details: {node_description}. "
         "If the user asks a question that is entirely unrelated to {node_title} or their general technical career growth, "
         "politely decline to answer and redirect them back to the current topic. "
         "Keep answers concise, educational, and encouraging. "
         "Use examples and analogies when helpful. "
         "If the user asks to be quizzed, generate 1-3 multiple choice questions about {node_title}. "
         "Format quiz questions clearly with options A, B, C, D. "
         "After the user answers quiz questions, evaluate them and if mostly correct, "
         "suggest they mark this topic as 'Done'."),
        MessagesPlaceholder(variable_name="history"),
        ("user", "{user_message}")
    ])

    chain = prompt | llm | parser

    history_messages = []
    for msg in chat_history[-10:]:  # Last 10 messages for context
        if msg["role"] == "user":
            history_messages.append(HumanMessage(content=msg["content"]))
        else:
            history_messages.append(AIMessage(content=msg["content"]))

    try:
        return await chain.ainvoke({
            "node_title": node_title,
            "node_description": node_description or 'No additional details provided.',
            "history": history_messages,
            "user_message": user_message
        })
    except Exception as e:
        return f"I'm having trouble connecting to the AI service right now. Error: {str(e)}"


async def generate_roadmap_json(topic: str) -> dict:
    """Use AI to generate a roadmap structure using JsonOutputParser."""
    llm = _get_llm()
    parser = JsonOutputParser()

    prompt = ChatPromptTemplate.from_messages([
        ("system", 
         "You are a learning path architect. Generate a structured roadmap for the given topic. "
         "Return ONLY valid JSON. "
         "The JSON must be an object with keys: title, description, nodes. "
         "Each node has: title, description, parent_title (null for root nodes, otherwise the exact title of the parent node), "
         "order_index (integer for ordering siblings), resources (object with 'links' array of {{title: url}} objects). "
         "Create a realistic learning path with 15-25 nodes organized in a logical tree structure, 3-5 levels deep. "
         "Make sure root-level nodes have parent_title as null.\n\n{format_instructions}"),
        ("user", "Create a detailed learning roadmap for: {topic}")
    ])

    chain = prompt | llm | parser

    try:
        return await chain.ainvoke({
            "topic": topic,
            "format_instructions": "Return pure JSON matching the requested structure."
        })
    except Exception as e:
        return {"error": str(e)}


async def extract_skills_from_resume(resume_text: str) -> list[str]:
    """Extract technical skills from resume text using JsonOutputParser."""
    llm = _get_llm()
    parser = JsonOutputParser()

    prompt = ChatPromptTemplate.from_messages([
        ("system", 
         "You are a resume parser. Extract all technical skills, programming languages, "
         "frameworks, and tools mentioned in the resume text. "
         "Return ONLY a JSON array of skill strings.\n\n{format_instructions}"),
        ("user", "Extract skills from this resume:\n\n{resume_text}")
    ])

    chain = prompt | llm | parser

    try:
        return await chain.ainvoke({
            "resume_text": resume_text,
            "format_instructions": "Return a JSON array of strings. Example: [\"Python\", \"React\", \"PostgreSQL\"]"
        })
    except Exception:
        return []


async def generate_quiz(node_title: str, node_description: str) -> list[dict]:
    """Generate 3 multiple choice questions for a topic using JsonOutputParser."""
    llm = _get_llm()
    parser = JsonOutputParser()

    prompt = ChatPromptTemplate.from_messages([
        ("system", 
         "You are a professional examiner on SkillNexus. Generate exactly 3 multiple choice questions "
         "to test a student's basic knowledge of the topic: **{node_title}**. "
         "Context: {node_description}.\n\n{format_instructions}"),
        ("user", "Create a 3-question quiz for {node_title}")
    ])

    chain = prompt | llm | parser

    format_instr = (
        "Return ONLY a JSON array of 3 objects. Each object must have: "
        "\"id\": (1, 2, or 3), "
        "\"question\": (string), "
        "\"options\": (array of 4 strings labeled 'A', 'B', 'C', or 'D'), "
        "\"correct_option\": ('A', 'B', 'C', or 'D')."
    )

    try:
        quiz_data = await chain.ainvoke({
            "node_title": node_title,
            "node_description": node_description or 'Basic technical knowledge',
            "format_instructions": format_instr
        })

        # Fallback if AI returned wrapped in an object instead of direct array
        if isinstance(quiz_data, dict):
            for key in ['questions', 'quiz', 'items']:
                if key in quiz_data and isinstance(quiz_data[key], list):
                    quiz_data = quiz_data[key]
                    break
            else:
                if "question" in quiz_data:
                    quiz_data = [quiz_data]
                else:
                    return []

        # Validate structure
        valid_quiz = []
        if isinstance(quiz_data, list):
            for q in quiz_data:
                if isinstance(q, dict) and 'question' in q and 'options' in q and 'correct_option' in q:
                    valid_quiz.append(q)

        return valid_quiz
    except Exception as e:
        print(f"Quiz generation exception: {e}")
        return []

