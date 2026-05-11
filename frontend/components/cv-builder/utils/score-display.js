import React from 'react';
import { CircularProgress, Box, Typography } from '@mui/material';

export default function ScoreDisplay({ results }) {
    if (!results) return null;

    const { score, breakdown, missing_keywords, tips, missing_sections } = results;

    const getScoreColor = (s) => {
        if (s >= 80) return '#10b981'; // Green
        if (s >= 50) return '#f59e0b'; // Amber
        return '#ef4444'; // Red
    };

    return (
        <div className="mt-8 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex flex-col md:flex-row items-center gap-8">
                {/* Score Circle */}
                <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                    <CircularProgress
                        variant="determinate"
                        value={score}
                        size={120}
                        thickness={5}
                        sx={{ color: getScoreColor(score) }}
                    />
                    <Box
                        sx={{
                            top: 0,
                            left: 0,
                            bottom: 0,
                            right: 0,
                            position: 'absolute',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <Typography variant="h4" component="div" color="text.secondary" sx={{ fontWeight: 'bold' }}>
                            {`${score}%`}
                        </Typography>
                    </Box>
                </Box>

                {/* Details */}
                <div className="flex-1">
                    <h3 className="text-xl font-bold text-primaryBlack mb-2 uppercase tracking-tight">ATS Match Analysis</h3>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="bg-homeBackgroundColor p-3 rounded-lg">
                            <p className="text-xs text-gray-500 uppercase font-bold">Keywords</p>
                            <p className="text-lg font-bold text-primaryBlack">{breakdown.keyword_match}%</p>
                        </div>
                        <div className="bg-homeBackgroundColor p-3 rounded-lg">
                            <p className="text-xs text-gray-500 uppercase font-bold">Sections</p>
                            <p className="text-lg font-bold text-primaryBlack">{breakdown.sections}%</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recommendations */}
            <div className="mt-6 space-y-6">
                {missing_keywords.length > 0 && (
                    <div>
                        <h4 className="text-sm font-bold text-primaryBlack mb-2 uppercase flex items-center gap-2">
                             Missing Keywords
                             <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded text-[10px]">{missing_keywords.length}</span>
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {missing_keywords.map((kw, i) => (
                                <span key={i} className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-xs border border-gray-200">
                                    {kw}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {tips.length > 0 && (
                    <div className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded">
                        <h4 className="text-sm font-bold text-blue-700 mb-1">Optimization Tips</h4>
                        <ul className="list-disc list-inside text-blue-600 text-sm space-y-1">
                            {tips.map((tip, i) => <li key={i}>{tip}</li>)}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
}
