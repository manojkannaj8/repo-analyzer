import React, { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';

export default function FileComplexityChart({ files = [] }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    const resizeObserver = new ResizeObserver(entries => {
      if (!entries || !entries.length) return;
      setWindowSize({ width: entries[0].contentRect.width, height: entries[0].contentRect.height });
    });
    if (containerRef.current) resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    if (!files || !files.length || !windowSize.width) return;

    // Use top 20 files, assume already sort-mapped or we slice
    const topFiles = files.slice(0, 20); 
    
    d3.select(svgRef.current).selectAll("*").remove();

    const width = windowSize.width;
    const height = Math.max(400, topFiles.length * 30 + 60);
    const margin = { top: 30, right: 30, bottom: 40, left: 160 };
    
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const maxComplexity = d3.max(topFiles, d => d.complexity_score) || 100;
    const xBaseDomainMax = Math.max(maxComplexity, 100);

    const x = d3.scaleLinear()
      .domain([0, xBaseDomainMax])
      .range([0, innerWidth]);

    const y = d3.scaleBand()
      .domain(topFiles.map(d => d.path))
      .range([0, innerHeight])
      .padding(0.2);

    const colorScale = d3.scaleLinear()
      .domain([0, xBaseDomainMax / 2, xBaseDomainMax])
      .range(["#39ff14", "#e2d810", "#ff1439"]);

    // Axes
    svg.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(x).ticks(5))
      .attr("class", "text-gray-400 font-mono text-xs")
      .call(g => g.select(".domain").attr("stroke", "#333"))
      .call(g => g.selectAll(".tick line").attr("stroke", "#333"));

    // Label for X Axis
    svg.append("text")
      .attr("x", innerWidth / 2)
      .attr("y", innerHeight + 35)
      .attr("text-anchor", "middle")
      .attr("class", "text-gray-400 font-mono text-xs fill-gray-500")
      .text("Complexity Score");

    svg.append("g")
      .call(d3.axisLeft(y).tickFormat(d => d.length > 25 ? "..." + d.slice(-22) : d))
      .attr("class", "text-gray-300 font-mono text-xs")
      .call(g => g.select(".domain").attr("stroke", "transparent"))
      .call(g => g.selectAll(".tick line").attr("stroke", "transparent"));

    const tooltip = d3.select("body")
      .append("div")
      .style("opacity", 0)
      .style("position", "absolute")
      .attr("class", "bg-navy-bg border border-cyan-accent text-white p-3 rounded shadow-[0_0_15px_rgba(0,217,255,0.3)] font-mono text-xs z-50 transition-opacity pointer-events-none");

    svg.selectAll("rect")
      .data(topFiles)
      .join("rect")
      .attr("y", d => y(d.path))
      .attr("height", y.bandwidth())
      .attr("fill", d => colorScale(d.complexity_score))
      .attr("rx", 3)
      .attr("class", "cursor-pointer transition-colors duration-200")
      .on("mouseover", (event, d) => {
        d3.select(event.currentTarget).attr("fill", "#00d9ff");
        tooltip.transition().duration(200).style("opacity", 1);
        tooltip.html(`
          <div class="font-bold text-cyan-accent mb-2 break-all max-w-[250px] whitespace-normal leading-tight border-b border-gray-800 pb-2">${d.path}</div>
          <div class="grid grid-cols-2 gap-x-4 gap-y-2 mt-2">
            <span class="text-gray-400">Complexity:</span> <span class="text-white font-bold text-right">${(d.complexity_score||0).toFixed(1)}</span>
            <span class="text-gray-400">Lines:</span> <span class="text-white text-right">${d.lines}</span>
            <span class="text-gray-400">Language:</span> <span class="text-green-accent text-right">${d.language || 'N/A'}</span>
          </div>
        `)
          .style("left", (event.pageX + 15) + "px")
          .style("top", (event.pageY - 28) + "px");
      })
      .on("mousemove", (event) => {
        tooltip.style("left", (event.pageX + 15) + "px")
               .style("top", (event.pageY - 28) + "px");
      })
      .on("mouseout", (event, d) => {
        d3.select(event.currentTarget).attr("fill", colorScale(d.complexity_score));
        tooltip.transition().duration(500).style("opacity", 0);
      })
      .on("click", (event, d) => setSelectedFile(d))
      .attr("x", 0)
      .attr("width", 0)
      .transition()
      .duration(1000)
      .ease(d3.easeCubicOut)
      .delay((d, i) => i * 40) // Stagger animation
      .attr("width", d => x(d.complexity_score));

    return () => tooltip.remove();

  }, [files, windowSize]);

  return (
    <div className="flex flex-col xl:flex-row gap-4 w-full h-[500px] relative" ref={containerRef}>
      <div className="flex-1 overflow-x-auto overflow-y-auto border border-gray-800 rounded-lg bg-navy-bg p-4 shadow-[inset_0_0_20px_rgba(0,217,255,0.02)] h-full scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent">
        <h3 className="font-syne text-xl text-white mb-2 flex items-center justify-between">
          Top Complex Files
          <span className="text-xs font-mono text-gray-500">Click a bar for details</span>
        </h3>
        {(!files || files.length === 0) ? (
          <div className="flex items-center justify-center h-full text-gray-500 font-mono text-sm">No file data available</div>
        ) : (
          <svg ref={svgRef}></svg>
        )}
      </div>
      
      {selectedFile && (
        <div className="w-full xl:w-80 bg-navy-bg border border-green-accent rounded-lg p-5 shadow-[0_0_15px_rgba(57,255,20,0.15)] animate-in fade-in slide-in-from-right-4 duration-300 flex flex-col xl:mt-0 mt-4 h-full xl:h-auto overflow-y-auto">
          <div className="flex justify-between items-center mb-4 border-b border-green-accent/30 pb-3">
            <h4 className="text-green-accent font-syne text-lg font-bold">File Information</h4>
            <button onClick={() => setSelectedFile(null)} className="text-gray-400 hover:text-white transition-colors text-2xl leading-none -mt-1">&times;</button>
          </div>
          <div className="font-mono text-sm space-y-4">
            <div>
              <span className="text-gray-500 block text-[10px] uppercase tracking-wider mb-1">Path</span>
              <span className="text-cyan-accent break-all bg-gray-900/50 p-3 flex border border-gray-800 rounded">{selectedFile.path}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-900/80 p-4 rounded border border-gray-800 flex flex-col items-center justify-center">
                <span className="text-gray-500 block text-[10px] uppercase tracking-wider mb-2">Complexity</span>
                <span className="text-white text-2xl font-bold">{selectedFile.complexity_score.toFixed(1)}</span>
              </div>
              <div className="bg-gray-900/80 p-4 rounded border border-gray-800 flex flex-col items-center justify-center">
                <span className="text-gray-500 block text-[10px] uppercase tracking-wider mb-2">Lines</span>
                <span className="text-white text-2xl font-bold">{selectedFile.lines}</span>
              </div>
            </div>
            <div className="bg-gray-900/80 p-3 rounded border border-gray-800 flex items-center justify-between">
              <span className="text-gray-500 uppercase tracking-wider text-[10px]">Language</span>
              <span className="text-green-accent font-bold bg-green-accent/10 px-2 py-1 rounded">{selectedFile.language || 'N/A'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
