document.addEventListener("DOMContentLoaded", () => {
    const chatBox = document.getElementById("chat-box");
    const userInput = document.getElementById("user-input");
    const sendBtn = document.getElementById("send-btn");
    const voiceBtn = document.getElementById("voice-btn");

    const API_URL = "http://127.0.0.1:5000/chat";

    // --- Speech Synthesis (Text-to-Speech) ---
    const synth = window.speechSynthesis;

    function speak(text) {
        if (synth.speaking) {
            console.error("speechSynthesis.speaking");
            return;
        }
        if (text !== "") {
            const utterThis = new SpeechSynthesisUtterance(text);
            utterThis.onend = function (event) {
                console.log("SpeechSynthesisUtterance.onend");
            };
            utterThis.onerror = function (event) {
                console.error("SpeechSynthesisUtterance.onerror");
            };
            synth.speak(utterThis);
        }
    }

    // --- Speech Recognition (Speech-to-Text) ---
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = "en-US";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onresult = function(event) {
            const speechResult = event.results[0][0].transcript;
            userInput.value = speechResult;
            sendMessage(); // Automatically send after speech input
        };

        recognition.onspeechend = function() {
            recognition.stop();
        };

        recognition.onerror = function(event) {
            console.error("Speech Recognition error:", event.error);
        };

    } else {
        voiceBtn.style.display = "none"; // Hide button if API not supported
        console.log("Speech Recognition not supported in this browser.");
    }


    // --- Core Chat Functions ---
    async function sendMessage() {
        const messageText = userInput.value.trim();
        if (messageText === "") return;

        addMessageToChatBox("user", messageText);
        userInput.value = "";

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ message: messageText }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            const aiResponse = data.response;

            addMessageToChatBox("ai", aiResponse);
            speak(aiResponse); // Speak the AI's response

        } catch (error) {
            console.error("Error sending message:", error);
            const errorMessage = "Sorry, I'm having trouble connecting to the server. Please try again later.";
            addMessageToChatBox("ai", errorMessage);
            speak(errorMessage);
        }
    }

    function addMessageToChatBox(sender, text) {
        const messageElement = document.createElement("div");
        messageElement.classList.add("chat-message", sender);

        const messageTextElement = document.createElement("div");
        messageTextElement.classList.add("message-text");
        messageTextElement.textContent = text;

        messageElement.appendChild(messageTextElement);
        chatBox.appendChild(messageElement);
        chatBox.scrollTop = chatBox.scrollHeight; // Scroll to the bottom
    }

    // --- Event Listeners ---
    sendBtn.addEventListener("click", sendMessage);
    userInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            sendMessage();
        }
    });

    if (recognition) {
        voiceBtn.addEventListener("click", () => {
            recognition.start();
        });
    }

    // Initial greeting
    const initialMessage = "Hello! I'm an AI harm reduction peer. You can ask me about different substances, and I'll do my best to provide you with information to help you stay safe. How can I help you today?";
    addMessageToChatBox("ai", initialMessage);
    speak(initialMessage);
});