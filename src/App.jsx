import { Toaster } from 'react-hot-toast';
import { GoogleGenAI } from "@google/genai";
import Groq from 'groq-sdk';
import "./styles/App.scss";
import { PiTelevision } from "react-icons/pi";
import { useEffect, useState, useReducer } from "react";
import InfoCard from "./components/InfoCard/InfoCard.jsx";
import ResultsList from "./components/ResultsList/ResultsList.jsx";
import toast from "react-hot-toast";
import { BiCoffee } from 'react-icons/bi';

export default function App() {

  useEffect(() => {
    window.history.scrollRestoration = "manual";
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const [mediaInfo, setMediaInfo] = useState({name: "", rating: "", desc: ""});

  const [aiSummary, setAiSummary] = useState("");
  const [aiLoading, setAiLoading] = useState("");

  const [showInfoShowing, setShowInfoShowing] = useState(false);


  const handleSubmit = async (e) => {

    e.preventDefault();

    setSearchResults([]);

    setLoading(true);

    setShowInfoShowing(false);

    if(!searchQuery){
      setLoading(false);

      if(!loading){
        toast.error("please enter a movie/show to search");
      }

      return;
    }

    const url = `https://api.themoviedb.org/3/search/multi?query=${encodeURIComponent(searchQuery)}`;

    const options = {
      method: "GET",
      headers: {
        accept: "application/json",
        Authorization: `Bearer ${import.meta.env.VITE_TMDB_TOKEN}`,
      }
    };

    try{

      const response = await fetch(url, options);

      if(!response.ok){
        throw new Error("Failed to find show!");
      }

      const data = await response.json();
      console.log(data);
      const filteredResults = data.results.filter(item => item.media_type === "tv" || item.media_type === "movie");
      setSearchResults(filteredResults);
      setLoading(false);

    }catch(error){
      console.log(error.message);
      toast.error(error.message);
    }

  };

  const generateAiGuidance = async (currentMedia) => {
    setAiLoading(true);
    setAiSummary("");

    const toastId = toast.loading("✨ generating ai insights...");

    try{
      const ai = new GoogleGenAI({apiKey: import.meta.env.VITE_GEMINI_KEY});

      const prompt = `
        You are an expert film rating analyst. Analyze the following movie for parental guidance suitability:
        Title: ${currentMedia.name}
        Official Rating: ${currentMedia.rating}
        Plot Summary: ${currentMedia.desc}

        Provide a concise, blunt breakdown, discussing mature content themes(list explicit themes like violence, gore, or drug usage here),language & dialogue (describe the severity and frequency of profanity),age recommendation & verdict (give a clear recommended target age and a 2-sentence final decision. Your response should be purely text-based with no markdown syntax. Character limit of 300. Keep it concise).
      `;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      setAiSummary(aiResponse.text);
      console.log(aiResponse.text);

      toast.success("ai insights successfully generated!", {id: toastId});
    
    }catch(error){
      console.warn(error.message);

      toast.error("error loading insights. model unavailable.", {id: toastId});

      setAiSummary("failed to generate ai advisory statement. trying again...");

      const gemToast = toast.loading("trying another model...");
        
      if(error.status === "RESOURCE_EXHAUSTED" || error.status === "UNAVAILABLE" || error.message.includes("quota")){
      
        setAiLoading(true);
          
        try{

          const groq = new Groq({
            apiKey: import.meta.env.VITE_GROQ_KEY,
            dangerouslyAllowBrowser: true
          });

          const gPrompt = `
          You are an expert film rating analyst. Analyze the following movie for parental guidance suitability:
          Title: ${currentMedia.name}
          Official Rating: ${currentMedia.rating}
          Plot Summary: ${currentMedia.desc}

          Provide a concise, blunt breakdown, discussing mature content themes(list explicit themes like violence, gore, or drug usage here),language & dialogue (describe the severity and frequency of profanity),age recommendation & verdict (give a clear recommended target age and a 2-sentence final decision. Your response should be purely text-based with no markdown syntax. Character limit of 300. Keep it concise).
        `;

        const chatCompletions = await groq.chat.completions.create({
          messages: [{role: "user", content: gPrompt}],
          model: "llama-3.3-70b-versatile",
        });

        const aiText = chatCompletions.choices[0]?.message?.content || "";

        setAiSummary(aiText);
        console.log(aiText);

        toast.dismiss(toastId);

        toast.success("ai insights successfully generated!", {id: gemToast});
  
        }catch(error){
          console.error(error);

          toast.dismiss(gemToast);
          toast.error("error loading insights. models unavailable.", {id: toastId});

          setAiSummary("failed to generate AI advisory statement. Please try again later");
        }finally{
          setAiLoading(false);
        }
      }


    }finally{
      setAiLoading(false);
    }
  }

  const handleSelectedMedia = async (item) => {
    setMediaInfo(null);
    setSearchResults([]);
    let ratingUrl;

    if(item.media_type === "movie"){
      setLoading(true);

      if(loading){
        toast.loading("Loading movie/show data");
      }

      ratingUrl = `https://api.themoviedb.org/3/movie/${item.id}/release_dates`;

      const options = {
        method: "GET",
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_TMDB_TOKEN}`
        }
      };

      try{
        const response = await fetch(ratingUrl, options);

        if(!response.ok){
          throw new Error("Failed to fetch rating data");
        }

        setLoading(false);

        const data = await response.json();
        const usRelease = data.results.find(item => item.iso_3166_1 === "US");

        const pgRating = usRelease && usRelease.release_dates[0]?.certification ? usRelease.release_dates[0]?.certification : "Not Rated";

        setMediaInfo({name: item.title, 
          rating: pgRating, desc: item.overview});

        const freshMediaInfo = {
          name: item.title,
          rating: pgRating,
          desc: item.overview
        };

        setShowInfoShowing(true);
        generateAiGuidance(freshMediaInfo);

      }catch(error){
        toast.error(error.message);
      }

    }else{
      ratingUrl = `https://api.themoviedb.org/3/tv/${item.id}/content_ratings`;

      const options = {
        method: "GET",
        headers: {
          accept: "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_TMDB_TOKEN}`
        }
      }

      try{
        const response = await fetch(ratingUrl, options);

        if(!response.ok){
          throw new Error("Failed to fetch rating data");
        }

        const data = await response.json();
        console.log(data);
        const usRating = data.results.find(item => item.iso_3166_1 === "US");

        const pgRating = usRating && usRating.rating ? usRating.rating : "Not Rated";

        setMediaInfo({name: item.name, 
          rating: pgRating, desc: item.overview});

        const freshMediaInfo = {
          name: item.name,
          rating: pgRating,
          desc: item.overview
        };

        setLoading(false);

        console.log(freshMediaInfo);

        setShowInfoShowing(true);
        generateAiGuidance(freshMediaInfo);

      }catch(error){
        toast.error(error.message);
      }
    }

  }

  return (
    
    <div className="pglens-container">

      <Toaster position="top-center" reverseOrder={false} toastOptions={{
        style: {
          background: "white",
          color: "rgba(1, 10, 56, 0.9)",
          marginTop: "1em"
        }
      }}/>

        <nav className="pglens-nav">
          <div className="logo">
            pg<span className="logo-blue">lens</span>
          </div>
        </nav>

        <main className="main-content">

          <div className="hero-section">
            enter a movie or show name to get ✨<span className="ai-backed">ai-backed</span> parental guidance info.
          </div>

          <section className="movie-search-section">
            <p className="movie-search-header">
              <PiTelevision className="tv-icons"/>
              <span>find a movie or show</span>
            </p>

            <div className="input-button">

              <form className="input-form" onSubmit={handleSubmit}>

                <label className="name-label">movie/show name:</label>

                <input type="text" placeholder="enter a movie or show you like..." id="movie-name-box" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}/>
                
                <button type="submit" className="search-movie-btn">
                  {loading ? "loading..." : "search"}
                </button>

              </form>

            </div>

            <div className="series-episode-div" style={{
              height: searchResults || showInfoShowing ? "300px": "0px",
            }}>

                {searchResults && <ResultsList results={searchResults} onSelectItem={handleSelectedMedia}/>}

                {showInfoShowing && <InfoCard showName={mediaInfo.name} showRating={mediaInfo.rating} summary={aiSummary} loading={aiLoading}/>}

              </div>

          </section>

        </main>


        <footer className="footer">
          
          <div className='built-div'>
            <span>built by 
            </span> <a href="https://x.com/athsocial" className="twitter-username">@athsocial</a>
          </div>

            <div className="model-coffee">
            <div className="model-used">models used:
              <span className='model-name'> gemini-2.5-flash & llama-3.3</span>
            </div>
            <strong>&#124;</strong>
            <div className='coffee'>like what i do?: <BiCoffee className='coffee-icon'/>
              <a href="https://flutterwave.com/donate/yvzznvqpr6jv" className='flutter-link'>buy me a coffee</a>
            </div>
          </div>
        </footer>

      </div>
  )
}
