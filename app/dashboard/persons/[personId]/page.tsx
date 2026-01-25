"use client";

import { Box, Typography } from "@mui/material";

export default function PersonPage() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5">Person Details</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        View person information and related data.
      </Typography>
    </Box>
  );
}
