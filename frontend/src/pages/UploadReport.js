import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Container,
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Alert,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  LinearProgress
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

const UploadReport = () => {
  const navigate = useNavigate();
  
  const [activeStep, setActiveStep] = useState(0);
  const [reportType, setReportType] = useState('');
  const [reportFile, setReportFile] = useState(null);
  const [reportData, setReportData] = useState({
    creatineLevel: '',
    ureaLevel: '',
    albuminLevel: '',
    uricAcidLevel: '',
    egfrvalue: '',
    acrvalue: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [prediction, setPrediction] = useState(null);
  const [predictLoading, setPredictLoading] = useState(false);
  
  const steps = ['Select Report Type', 'Upload Report File', 'Enter Report Details', 'View Prediction'];
  
  const handleNext = () => {
    if (activeStep === 0 && !reportType) {
      setError('Please select a report type');
      return;
    }
    
    if (activeStep === 1 && !reportFile) {
      setError('Please upload a report file');
      return;
    }
    
    if (activeStep === 2) {
      // Validate required fields
      if (!reportData.creatineLevel || !reportData.ureaLevel || !reportData.albuminLevel) {
        setError('Please fill in all required fields');
        return;
      }
      
      // Run prediction before moving to next step
      handlePrediction();
    } else {
      setError('');
      setActiveStep((prevStep) => prevStep + 1);
    }
  };
  
  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };
  
  const handleReportTypeChange = (e) => {
    setReportType(e.target.value);
  };
  
  const handleFileChange = (e) => {
    if (e.target.files.length > 0) {
      setReportFile(e.target.files[0]);
    }
  };
  
  const handleReportDataChange = (e) => {
    const { name, value } = e.target;
    setReportData((prevData) => ({
      ...prevData,
      [name]: value
    }));
  };
  
  const handlePrediction = async () => {
    try {
      setPredictLoading(true);
      setError('');
      
      // Format data for the ML model
      const mlData = {
        "CREATININE (mg/dL)": parseFloat(reportData.creatineLevel),
        "UREA (mg/dL)": parseFloat(reportData.ureaLevel),
        "ALBUMIN (g/dL)": parseFloat(reportData.albuminLevel),
        "URIC ACID (mg/dL)": parseFloat(reportData.uricAcidLevel || 0),
        "eGFR": parseFloat(reportData.egfrvalue || 0),
        "ACR": parseFloat(reportData.acrvalue || 0)
      };
      
      // Get token from localStorage
      const token = localStorage.getItem('token');
      
      // Send data to ML model
      const response = await axios.post('/api/ml/predict', {
        reportId: 'temp', // Temporary ID since we haven't saved the report yet
        reportData: mlData
      }, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      setPrediction(response.data);
      setActiveStep((prevStep) => prevStep + 1);
    } catch (error) {
      console.error('Error getting prediction:', error);
      setError(error.response?.data?.message || 'Failed to get prediction. Please try again.');
    } finally {
      setPredictLoading(false);
    }
  };
  
  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError('');
      
      const formData = new FormData();
      formData.append('reportType', reportType);
      formData.append('reportFile', reportFile);
      
      // Add the prediction result to the report data
      const reportDataWithPrediction = {
        ...reportData,
        predictionResult: prediction
      };
      
      formData.append('reportData', JSON.stringify(reportDataWithPrediction));
      
      // Get token from localStorage
      const token = localStorage.getItem('token');
      
      const response = await axios.post('/api/reports/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      });
      
      setSuccess('Report uploaded successfully!');
      
      // Navigate to the report detail page after a short delay
      setTimeout(() => {
        navigate(`/reports/${response.data.report._id}`);
      }, 1500);
    } catch (error) {
      console.error('Error uploading report:', error);
      setError(error.response?.data?.message || 'Failed to upload report. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Container 
      maxWidth="lg" 
      sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom align="center">
          Upload Medical Report
        </Typography>
        
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {success}
          </Alert>
        )}
        
        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
        
        <Box sx={{ mt: 2 }}>
          {activeStep === 0 && (
            <FormControl fullWidth>
              <InputLabel id="report-type-label">Report Type</InputLabel>
              <Select
                labelId="report-type-label"
                id="report-type"
                value={reportType}
                label="Report Type"
                onChange={handleReportTypeChange}
              >
                <MenuItem value="blood">Blood Test</MenuItem>
                <MenuItem value="urine">Urine Analysis</MenuItem>
                <MenuItem value="kidney_biopsy">Kidney Biopsy</MenuItem>
                <MenuItem value="other">Other</MenuItem>
              </Select>
            </FormControl>
          )}
          
          {activeStep === 1 && (
            <Box sx={{ textAlign: 'center' }}>
              <input
                accept=".pdf,.jpg,.jpeg,.png"
                style={{ display: 'none' }}
                id="report-file"
                type="file"
                onChange={handleFileChange}
              />
              <label htmlFor="report-file">
                <Button
                  variant="contained"
                  component="span"
                  startIcon={<CloudUploadIcon />}
                  sx={{ mb: 2 }}
                >
                  Select File
                </Button>
              </label>
              
              {reportFile && (
                <Typography variant="body1" sx={{ mt: 2 }}>
                  Selected file: {reportFile.name}
                </Typography>
              )}
              
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Supported formats: PDF, JPG, JPEG, PNG (Max size: 10MB)
              </Typography>
            </Box>
          )}
          
          {activeStep === 2 && (
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="CREATINE (mg/dL) *"
                  name="creatineLevel"
                  type="number"
                  value={reportData.creatineLevel}
                  onChange={handleReportDataChange}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="UREA (mg/dL) *"
                  name="ureaLevel"
                  type="number"
                  value={reportData.ureaLevel}
                  onChange={handleReportDataChange}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="ALBUMIN (g/dL) *"
                  name="albuminLevel"
                  type="number"
                  value={reportData.albuminLevel}
                  onChange={handleReportDataChange}
                  required
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="URIC ACID (mg/dL)"
                  name="uricAcidLevel"
                  type="number"
                  value={reportData.uricAcidLevel}
                  onChange={handleReportDataChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="eGFR"
                  name="egfrvalue"
                  type="number"
                  value={reportData.egfrvalue}
                  onChange={handleReportDataChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="ACR"
                  name="acrvalue"
                  type="number"
                  value={reportData.acrvalue}
                  onChange={handleReportDataChange}
                />
              </Grid>
              <Grid item xs={12}>
                <Typography variant="body2" color="text.secondary">
                  * Required fields
                </Typography>
              </Grid>
            </Grid>
          )}
          
          {activeStep === 3 && (
            <Box sx={{ textAlign: 'center', py: 2 }}>
              {predictLoading ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <CircularProgress size={60} sx={{ mb: 2 }} />
                  <Typography variant="h6">Analyzing your report data...</Typography>
                </Box>
              ) : prediction ? (
                <Box>
                  <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
                    IgA Nephropathy Prediction Results
                  </Typography>
                  
                  <Paper 
                    elevation={2} 
                    sx={{ 
                      p: 3, 
                      mb: 3, 
                      backgroundColor: prediction.prediction === 1 ? '#fff8e1' : '#e8f5e9',
                      maxWidth: '600px',
                      mx: 'auto'
                    }}
                  >
                    <Typography variant="h6" gutterBottom>
                      Prediction: {prediction.prediction === 1 ? 'Positive' : 'Negative'} for IgA Nephropathy
                    </Typography>
                    
                    <Box sx={{ mt: 2, mb: 2 }}>
                      <Typography variant="body1">
                        <strong>Confidence:</strong>
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                        <Box sx={{ width: '100%', mr: 1 }}>
                          <LinearProgress 
                            variant="determinate" 
                            value={prediction.probabilities[prediction.prediction] * 100} 
                            sx={{ 
                              height: 10, 
                              borderRadius: 5,
                              backgroundColor: 'rgba(0,0,0,0.1)',
                              '& .MuiLinearProgress-bar': {
                                backgroundColor: prediction.prediction === 1 ? '#ff9800' : '#4caf50'
                              }
                            }}
                          />
                        </Box>
                        <Box sx={{ minWidth: 35 }}>
                          <Typography variant="body2" color="text.secondary">
                            {Math.round(prediction.probabilities[prediction.prediction] * 100)}%
                          </Typography>
                        </Box>
                      </Box>
                    </Box>
                    
                    <Typography variant="body1" sx={{ mt: 2 }}>
                      {prediction.prediction === 1 
                        ? 'The model indicates a high probability of IgA Nephropathy based on the provided lab values. Please consult with a healthcare professional for proper diagnosis and treatment.'
                        : 'The model indicates a low probability of IgA Nephropathy based on the provided lab values. However, please consult with a healthcare professional for proper diagnosis.'}
                    </Typography>
                  </Paper>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    This prediction is based on machine learning analysis and should not replace professional medical advice.
                  </Typography>
                </Box>
              ) : (
                <Typography variant="body1" color="error">
                  No prediction data available. Please go back and try again.
                </Typography>
              )}
            </Box>
          )}
        </Box>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
          <Button
            disabled={activeStep === 0}
            onClick={handleBack}
          >
            Back
          </Button>
          
          <Box>
            {activeStep === steps.length - 1 ? (
              <Button
                variant="contained"
                onClick={handleSubmit}
                disabled={loading || !prediction}
                startIcon={loading && <CircularProgress size={20} />}
              >
                {loading ? 'Uploading...' : 'Save Report'}
              </Button>
            ) : (
              <Button
                variant="contained"
                onClick={handleNext}
                disabled={activeStep === 2 && predictLoading}
                sx={{
                  backgroundColor: '#2c2c2c',
                  color: 'white',
                  '&:hover': {
                    backgroundColor: '#1a1a1a',
                  },
                }}
              >
                {activeStep === 2 && predictLoading ? 'Processing...' : 'Next'}
              </Button>
            )}
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default UploadReport;