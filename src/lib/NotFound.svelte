<script lang="ts">
  import { getPagePath, HOME, POLYMERS, PREDICTOR } from "./pages";
</script>

<h1>404 - Not Found</h1>

<p>The page you are looking for does not exist. You may be looking for:</p>

<ul>
  <li><a href={getPagePath(HOME)}>Home</a></li>
  <li><a href={getPagePath(PREDICTOR)}>Prediction</a></li>
  <li><a href={getPagePath(POLYMERS)}>Polymers with preset parameters</a></li>
</ul>
