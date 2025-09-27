import os
from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

PSYCHONAUTWIKI_API_URL = "https://api.psychonautwiki.org/graphql"

@app.route("/chat", methods=["POST"])
def chat():
    user_message = request.json.get("message")
    if not user_message:
        return jsonify({"error": "No message provided"}), 400

    query = """
    query GetSubstance($query: String!) {
      substances(query: $query) {
        name
        addictionPotential
        toxicity
        summary
        effects {
            name
        }
        tolerance {
            full
            half
            zero
        }
      }
    }
    """

    payload = {
        "query": query,
        "variables": {
            "query": user_message
        }
    }

    headers = {
        "Content-Type": "application/json",
        "User-Agent": "PsychonautAPI/1.0"
    }

    try:
        response = requests.post(PSYCHONAUTWIKI_API_URL, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()

        if data.get("data") and data["data"].get("substances"):
            substance_data = data["data"]["substances"][0]
            name = substance_data.get("name", "N/A")
            addiction_potential = substance_data.get("addictionPotential", "N/A")
            toxicity = substance_data.get("toxicity", "N/A")

            ai_response = (
                f"Here is some information about {name} from PsychonautWiki:\n"
                f"- Addiction Potential: {addiction_potential}\n"
                f"- Toxicity: {toxicity}"
            )
        else:
            ai_response = f"Sorry, I couldn't find any information for '{user_message}' on PsychonautWiki."

    except requests.exceptions.RequestException as e:
        ai_response = f"Sorry, I couldn't fetch information from PsychonautWiki at the moment. Error: {e}"
    except (KeyError, IndexError):
        ai_response = f"Sorry, I couldn't parse the information for '{user_message}' from PsychonautWiki."


    return jsonify({"response": ai_response})

if __name__ == "__main__":
    app.run(debug=True, port=os.environ.get("PORT", 5000))