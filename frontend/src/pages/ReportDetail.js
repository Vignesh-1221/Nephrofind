import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Container, Typography, Paper, Box, Button, CircularProgress, Divider } from '@mui/material';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const ReportDetail = () => {
  const { id } = useParams();
  const { token } = useAuth();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [predicting, setPredicting] = useState(false);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const response = await axios.get(`/api/reports/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setReport(response.data);
        setLoading(false);
      } catch (err) {
        setError('Failed to load report details');
        setLoading(false);
      }
    };

    fetchReport();
  }, [id, token]);

  const runMLPrediction = async () => {
    setPredicting(true);
    try {
      // Send report data to the ML model endpoint
      const response = await axios.post('/api/ml/predict', {
        reportId: id,
        reportData: report.data // Assuming your report has a data field with relevant information
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setPrediction(response.data);
    } catch (err) {
      setError('Failed to get prediction from ML model');
    } finally {
      setPredicting(false);
    }
  };

  if (loading) {
    return (
      <Container sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error) {
    return (
      <Container sx={{ py: 4 }}>
        <Typography color="error" variant="h6">{error}</Typography>
      </Container>
    );
  }

  return (
    <Container sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          Report Details
        </Typography>
        
        <Box sx={{ my: 2 }}>
          <Typography variant="h6">Report ID: {report._id}</Typography>
          <Typography variant="body1">Date: {new Date(report.createdAt).toLocaleDateString()}</Typography>
          <Typography variant="body1">Type: {report.type}</Typography>
          
          {/* Display report details */}
          <Box sx={{ my: 2 }}>
            <Typography variant="h6">Report Information</Typography>
            <Typography variant="body1">{report.description}</Typography>
          </Box>
          
          {report.fileUrl && (
            <Box sx={{ my: 2 }}>
              <Typography variant="h6">Report File</Typography>
              <Button 
                variant="contained" 
                href={report.fileUrl} 
                target="_blank" 
                rel="noopener noreferrer"
              >
                View Report
              </Button>
            </Box>
          )}
        </Box>
        
        <Divider sx={{ my: 3 }} />
        
        {/* ML Model Integration */}
        <Box sx={{ my: 2 }}>
          <Typography variant="h5" gutterBottom>AI Analysis</Typography>
          
          {!prediction && (
            <Button 
              variant="contained" 
              color="primary" 
              onClick={runMLPrediction}
              disabled={predicting}
              sx={{ mt: 1 }}
            >
              {predicting ? 'Analyzing...' : 'Analyze Report with AI'}
            </Button>
          )}
          
          {predicting && (
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
              <CircularProgress size={24} sx={{ mr: 2 }} />
              <Typography>Processing your report with our AI model...</Typography>
            </Box>
          )}
          
          {prediction && (
            <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1 }}>
              <Typography variant="h6" gutterBottom>Analysis Results</Typography>
              
              <Typography variant="body1" gutterBottom>
                <strong>Prediction:</strong> {prediction.result}
              </Typography>
              
              {prediction.confidence && (
                <Typography variant="body1" gutterBottom>
                  <strong>Confidence:</strong> {(prediction.confidence * 100).toFixed(2)}%
                </Typography>
              )}
              
              {prediction.details && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" gutterBottom>Additional Details:</Typography>
                  <Typography variant="body2">{prediction.details}</Typography>
                </Box>
              )}
            </Box>
          )}
        </Box>
      </Paper>
    </Container>
  );
};

export default ReportDetail;