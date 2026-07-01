import React from "react";

interface EuropassCVPreviewProps {
  personalInfo: any;
  experiences: any[];
  educations: any[];
  skills: any[];
  languages: any[];
}

export const EuropassCVPreview: React.FC<EuropassCVPreviewProps> = ({
  personalInfo,
  experiences,
  educations,
  skills,
  languages,
}) => {
  const formatDate = (dateString?: string) => {
    if (!dateString) return "PRESENT";
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return dateString.toUpperCase();
      return `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
    } catch {
      return dateString.toUpperCase();
    }
  };

  const renderDescription = (text: string) => {
    if (!text) return null;
    const lines = text.split("\n").filter((line) => line.trim().length > 0);
    return (
      <ul className="list-disc ml-5 mt-2 text-sm text-gray-700 space-y-1">
        {lines.map((line, idx) => (
          <li key={idx}>{line.replace(/^[-*•]\s*/, "")}</li>
        ))}
      </ul>
    );
  };

  return (
    <div
      id="cv-preview-container"
      className="bg-white w-full max-w-[210mm] mx-auto min-h-[297mm] shadow-lg flex font-sans text-gray-800"
    >
      {/* Left Sidebar */}
      <div className="w-[32%] bg-[#f4f5f6] p-8 flex flex-col pt-12 shrink-0 items-center text-center">
        {personalInfo.photo_url && (
          <div className="w-[120px] h-[120px] rounded-full overflow-hidden border-4 border-white shadow-md mb-6 shrink-0 bg-gray-200">
            <img
              src={personalInfo.photo_url}
              alt="Profile"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <h1 className="text-3xl font-extrabold text-gray-700 leading-tight mb-8 break-words text-center w-full">
          {personalInfo.first_name} <br /> {personalInfo.last_name}
        </h1>

        <div className="flex flex-col gap-6 w-full text-left">
          {(personalInfo.address_line || personalInfo.city || personalInfo.country) && (
            <div>
              <h3 className="font-bold text-gray-800 text-sm mb-1">Address:</h3>
              <p className="text-sm text-gray-700">
                {[
                  personalInfo.address_line,
                  personalInfo.city,
                  personalInfo.postal_code,
                  personalInfo.country,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
          )}

          {personalInfo.phone && (
            <div>
              <h3 className="font-bold text-gray-800 text-sm mb-1">Phone number:</h3>
              <p className="text-sm text-gray-700">{personalInfo.phone}</p>
            </div>
          )}

          {personalInfo.email && (
            <div>
              <h3 className="font-bold text-gray-800 text-sm mb-1">Email address:</h3>
              <p className="text-sm text-gray-700">{personalInfo.email}</p>
            </div>
          )}

          {personalInfo.linkedin_url && (
            <div>
              <h3 className="font-bold text-gray-800 text-sm mb-1">LinkedIn:</h3>
              <p className="text-sm text-gray-700 break-words">
                {personalInfo.linkedin_url.replace(/^https?:\/\/(www\.)?/, "")}
              </p>
            </div>
          )}

          {personalInfo.website && (
            <div>
              <h3 className="font-bold text-gray-800 text-sm mb-1">Website:</h3>
              <p className="text-sm text-gray-700 break-words">
                {personalInfo.website.replace(/^https?:\/\/(www\.)?/, "")}
              </p>
            </div>
          )}

          {personalInfo.availability && (
            <div>
              <h3 className="font-bold text-gray-800 text-sm mb-1">Availability:</h3>
              <p className="text-sm text-gray-700">{formatDate(personalInfo.availability)}</p>
            </div>
          )}

          {/* LANGUAGE SKILLS */}
          {languages.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-300">
              <h3 className="font-bold text-gray-800 text-sm mb-3 uppercase tracking-wider">
                Language Skills
              </h3>
              <div className="flex flex-col gap-2">
                {languages.map((lang, i) => (
                  <div key={i} className="flex flex-col">
                    <span className="font-semibold text-gray-800 text-sm">{lang.language}</span>
                    <span className="text-gray-600 text-xs">{lang.proficiency}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Content */}
      <div className="w-[68%] p-8 bg-white flex flex-col pb-12 shrink-0">
        {/* Europass Logo */}
        <div className="flex justify-end mb-10 mt-2">
          <div className="flex items-center gap-3">
            <div className="bg-[#0f3a8b] w-12 h-8 flex items-center justify-center relative overflow-hidden">
              <div className="w-5 h-5 border border-yellow-400 rounded-full border-dashed animate-[spin_10s_linear_infinite]"></div>
            </div>
            <span className="text-[#3b125b] text-3xl font-sans tracking-wide font-medium lowercase">
              europass
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-10">
          {/* EDUCATION AND TRAINING */}
          {educations.length > 0 && (
            <div className="page-break-avoid">
              <h2 className="text-gray-600 text-[17px] font-medium uppercase tracking-wider mb-4">
                Education and Training
              </h2>
              <div className="relative border-l-2 border-[#1e4695] ml-2 pb-2">
                {educations.map((edu, i) => (
                  <div className="mb-6 relative pl-6 page-break-avoid" key={i}>
                    <div className="absolute w-[10px] h-[10px] bg-[#1e4695] rounded-full -left-[6px] top-1.5" />
                    <div className="text-sm font-bold text-[#1e4695] mb-1 uppercase tracking-wide">
                      {formatDate(edu.start_date)} –{" "}
                      {edu.is_current ? "PRESENT" : formatDate(edu.end_date)}
                      {[edu.city, edu.country].filter(Boolean).length > 0 &&
                        ` – ${[edu.city, edu.country].filter(Boolean).join(", ")}`}
                    </div>
                    <h3 className="text-[16px] font-bold text-gray-800 leading-snug">
                      {edu.title}
                    </h3>
                    <div className="text-[15px] text-gray-600">{edu.institution}</div>
                    {renderDescription(edu.description)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WORK EXPERIENCE */}
          {experiences.length > 0 && (
            <div className="page-break-avoid">
              <h2 className="text-gray-600 text-[17px] font-medium uppercase tracking-wider mb-4">
                Work Experience
              </h2>
              <div className="relative border-l-2 border-[#1e4695] ml-2 pb-2">
                {experiences.map((exp, i) => (
                  <div className="mb-6 relative pl-6 page-break-avoid" key={i}>
                    <div className="absolute w-[10px] h-[10px] bg-[#1e4695] rounded-full -left-[6px] top-1.5" />
                    <div className="text-sm font-bold text-[#1e4695] mb-1 uppercase tracking-wide">
                      {formatDate(exp.start_date)} –{" "}
                      {exp.is_current ? "PRESENT" : formatDate(exp.end_date)}
                      {[exp.city, exp.country].filter(Boolean).length > 0 &&
                        ` – ${[exp.city, exp.country].filter(Boolean).join(", ")}`}
                    </div>
                    <h3 className="text-[16px] font-bold text-gray-800 leading-snug">
                      {exp.title}
                    </h3>
                    <div className="text-[15px] text-gray-600">{exp.employer}</div>
                    {renderDescription(exp.description)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DIGITAL SKILLS */}
          {skills.length > 0 && (
            <div className="ml-2">
              <h2 className="text-gray-600 text-[17px] font-medium uppercase tracking-wider mb-4">
                Digital Skills
              </h2>
              <div className="pl-6 flex flex-wrap gap-x-2 gap-y-1 text-sm text-gray-600">
                {skills.map((skill, i) => (
                  <React.Fragment key={i}>
                    <span className={skill.level === "Expert" ? "font-bold text-gray-800" : ""}>
                      {skill.name}
                    </span>
                    {i < skills.length - 1 && <span className="text-gray-300">/</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
