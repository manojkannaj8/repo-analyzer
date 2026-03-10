import React, { useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';

export default function DependencyGraph({ dependencies = [] }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const resizeObserver = new ResizeObserver(entries => {
      if (!entries || !entries.length) return;
      const { width, height } = entries[0].contentRect;
      setWindowSize({ width, height: height || 500 });
    });
    if (containerRef.current) resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    if (!dependencies || !dependencies.length || !windowSize.width || !windowSize.height) return;
    
    // Create hierarchy nodes & links
    const nodes = [{ id: 'root', group: 0, name: 'Repository', radius: 35, x: windowSize.width/2, y: windowSize.height/2 }];
    const links = [];

    dependencies.forEach((dep) => {
      const isDirect = dep.type === 'direct';
      nodes.push({
        id: dep.name,
        group: isDirect ? 1 : 2,
        name: dep.name,
        version: dep.version,
        type: dep.type,
        radius: isDirect ? 18 : 10,
        x: windowSize.width / 2 + (Math.random() - 0.5) * 20, // start near center for spring boom effect
        y: windowSize.height / 2 + (Math.random() - 0.5) * 20
      });
      links.push({
        source: 'root',
        target: dep.name,
        type: isDirect ? 'direct' : 'dev'
      });
    });

    d3.select(svgRef.current).selectAll("*").remove();

    const svg = d3.select(svgRef.current)
      .attr("width", windowSize.width)
      .attr("height", windowSize.height);

    const zoom = d3.zoom()
      .scaleExtent([0.2, 4])
      .on("zoom", (event) => g.attr("transform", event.transform));

    svg.call(zoom);

    const g = svg.append("g");

    // Container for defs (glow effects)
    const defs = svg.append("defs");
    
    // Main glowing filter
    const filter = defs.append("filter")
      .attr("id", "neon-glow")
      .attr("x", "-50%")
      .attr("y", "-50%")
      .attr("width", "200%")
      .attr("height", "200%");
      
    filter.append("feGaussianBlur")
      .attr("stdDeviation", "3")
      .attr("result", "coloredBlur");
      
    const feMerge = filter.append("feMerge");
    feMerge.append("feMergeNode").attr("in", "coloredBlur");
    feMerge.append("feMergeNode").attr("in", "SourceGraphic");

    // Physics Simulation
    const simulation = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id(d => d.id).distance(d => d.type === 'direct' ? 120 : 200))
      .force("charge", d3.forceManyBody().strength(d => d.group === 0 ? -1000 : -200))
      .force("center", d3.forceCenter(windowSize.width / 2, windowSize.height / 2))
      .force("collide", d3.forceCollide().radius(d => d.radius + 15).iterations(2));

    const link = g.append("g")
      .attr("stroke-opacity", 0.4)
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", d => d.type === 'direct' ? 2 : 1)
      .attr("stroke", d => d.type === 'direct' ? "#00d9ff" : "#1e3a5f");

    const tooltip = d3.select("body")
      .append("div")
      .style("opacity", 0)
      .style("position", "absolute")
      .attr("class", "bg-navy-bg border border-cyan-accent text-white p-3 rounded shadow-[0_0_15px_rgba(0,217,255,0.4)] font-mono text-xs z-50 pointer-events-none transition-opacity");

    const node = g.append("g")
      .selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("r", d => d.radius)
      .attr("fill", d => {
        if (d.group === 0) return "#00aaee"; // Center
        if (d.group === 1) return "#00d9ff"; // Direct
        return "#122a45"; // Dev
      })
      .attr("stroke", d => d.group === 0 ? "#ffffff" : (d.group === 1 ? "#39ff14" : "#2a4b63"))
      .attr("stroke-width", d => d.group === 0 ? 3 : 1)
      .style("filter", "url(#neon-glow)")
      .call(drag(simulation))
      .on("mouseover", (event, d) => {
        if (d.group === 0) return;
        d3.select(event.currentTarget).attr("stroke", "#39ff14").attr("stroke-width", 2);
        
        // Highlight links
        link.attr("stroke-opacity", l => l.target.id === d.id ? 1 : 0.1)
            .attr("stroke-width", l => l.target.id === d.id ? 3 : (l.type === 'direct' ? 2 : 1));

        tooltip.transition().duration(200).style("opacity", 1);
        tooltip.html(`
          <div class="font-bold text-cyan-accent text-sm mb-1 border-b border-gray-700 pb-1">${d.name}</div>
          <div class="text-gray-300 grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 mt-2">
            <span>Version:</span> <span class="text-white font-bold">${d.version || 'latest'}</span>
            <span>Type:</span> 
            <span class="inline-block px-1.5 py-0.5 mt-0.5 rounded text-[10px] uppercase tracking-wider ${
              d.type === 'direct' ? 'bg-cyan-accent/20 text-cyan-accent border border-cyan-accent/30 w-max' : 'bg-gray-800 text-gray-300 border border-gray-600 w-max'
            }">${d.type}</span>
          </div>
        `)
          .style("left", (event.pageX + 20) + "px")
          .style("top", (event.pageY - 20) + "px");
      })
      .on("mousemove", (event) => {
        tooltip.style("left", (event.pageX + 20) + "px")
               .style("top", (event.pageY - 20) + "px");
      })
      .on("mouseout", (event, d) => {
        d3.select(event.currentTarget).attr("stroke", d.group === 1 ? "#39ff14" : (d.group === 2 ? "#2a4b63" : "#ffffff"))
          .attr("stroke-width", d.group === 0 ? 3 : 1);
        
        // Restore links
        link.attr("stroke-opacity", 0.4)
            .attr("stroke-width", l => l.type === 'direct' ? 2 : 1);

        tooltip.transition().duration(500).style("opacity", 0);
      });

    const labels = g.append("g")
      .selectAll("text")
      .data(nodes)
      .join("text")
      .attr("text-anchor", "middle")
      .attr("dy", d => d.group === 0 ? ".3em" : d.radius + 14)
      .attr("fill", "white")
      .attr("class", d => d.group === 0 ? "font-syne font-bold text-[10px] tracking-widest pointer-events-none drop-shadow-md" : "font-mono text-[10px] pointer-events-none opacity-80")
      .text(d => d.group === 0 ? "REPO" : (d.group === 1 ? d.name : ""));

    simulation.on("tick", () => {
      link
        .attr("x1", d => d.source.x)
        .attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x)
        .attr("y2", d => d.target.y);

      node
        .attr("cx", d => Math.max(d.radius, Math.min(windowSize.width - d.radius, d.x)))
        .attr("cy", d => Math.max(d.radius, Math.min(windowSize.height - d.radius, d.y)));

      labels
        .attr("x", d => Math.max(d.radius, Math.min(windowSize.width - d.radius, d.x)))
        .attr("y", d => Math.max(d.radius, Math.min(windowSize.height - d.radius, d.y)));
    });

    return () => {
      simulation.stop();
      tooltip.remove();
    };

    function drag(simulation) {
      function dragstarted(event, d) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      }
      function dragged(event, d) {
        d.fx = event.x;
        d.fy = event.y;
      }
      function dragended(event, d) {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      }
      return d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended);
    }

  }, [dependencies, windowSize]);

  return (
    <div className="w-full h-[600px] relative border border-gray-800 rounded-lg bg-navy-bg shadow-[inset_0_0_30px_rgba(0,0,0,0.8)] overflow-hidden" ref={containerRef}>
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <h3 className="text-white font-syne text-xl drop-shadow-lg">Dependency Network</h3>
        <p className="text-cyan-accent font-mono text-xs opacity-70 mt-1">Scroll to zoom • Drag nodes to explore</p>
      </div>
      {(!dependencies || dependencies.length === 0) ? (
        <div className="flex items-center justify-center w-full h-full text-gray-500 font-mono text-sm">No dependency data available</div>
      ) : (
        <svg ref={svgRef} className="w-full h-full cursor-grab active:cursor-grabbing text-white"></svg>
      )}
    </div>
  );
}
