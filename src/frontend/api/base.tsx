const api_url = "http://localhost:8000/";

export const apiCall = async (route: string, content: any) => {
    try {
        const response = await fetch(`${api_url}${route}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(content),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        console.error("Error during API call:", error);
        throw error;
    }
};
