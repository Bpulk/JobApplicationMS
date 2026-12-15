package com.jobApplication.JobMS.job.impl;

import com.jobApplication.JobMS.job.clients.CompanyClient;
import com.jobApplication.JobMS.job.Job;
import com.jobApplication.JobMS.job.JobRepository;
import com.jobApplication.JobMS.job.JobService;
import com.jobApplication.JobMS.job.clients.ReviewClient;
import com.jobApplication.JobMS.job.external.Company;
import com.jobApplication.JobMS.job.dto.JobWithCompanyDTO;
import com.jobApplication.JobMS.job.external.Review;
import com.jobApplication.JobMS.job.mapper.JobMapper;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class JobServiceImpl implements JobService {

    JobRepository jobRepository;

    @Autowired
    RestTemplate restTemplate;
    @Autowired
    CompanyClient companyClient;
    @Autowired
    ReviewClient reviewClient;

    int attempt = 0;

    public JobServiceImpl(JobRepository jobRepository) {
        this.jobRepository = jobRepository;
    }
    //@CircuitBreaker(name = "companyBreaker", fallbackMethod = "companyBreakerFallback")
    @Retry(name = "companyBreaker", fallbackMethod = "companyBreakerFallback")
    @Override
    public List<JobWithCompanyDTO> findAll() {
        System.out.println("Attempts : " + ++attempt);

        List<Job> jobs = jobRepository.findAll();
        return jobs.stream().map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<String> companyBreakerFallback(Exception e){
        List<String> ls = new ArrayList<>();
        ls.add("Dummy");
        return ls;
    }

    public JobWithCompanyDTO convertToDto(Job job){

        //Company company = restTemplate.getForObject("http://COMPANYMS:8082/companies/" + job.getCompanyId(), Company.class);
        Company company = companyClient.getCompany(job.getCompanyId());
//        ResponseEntity<List<Review>> reviewReponse = restTemplate.exchange("http://REVIEWMS:8083/reviews?companyId=" + job.getCompanyId(),
//                HttpMethod.GET,
//                null,
//                new ParameterizedTypeReference<List<Review>>() {
//                });

        List<Review> reviews = reviewClient.getReviews(job.getCompanyId());
        JobWithCompanyDTO jobWithCompanyDTO = JobMapper.mapToJobWithCompanyDto(job,company,reviews);
        return jobWithCompanyDTO;
    }

    @Override
    public void createjob(Job job) {
        jobRepository.save(job);
    }

    @Override
    public JobWithCompanyDTO getJobById(Long id) {
        Job job = jobRepository.findById(id).orElse(null);
        return convertToDto(job);
    }

    @Override
    public boolean deleteJobById(Long id) {
        try {
            jobRepository.deleteById(id);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    public boolean updateJob(Long id, Job updatedContent) {
        Optional<Job> jobOptional = jobRepository.findById(id);
        if (jobOptional.isPresent()) {
            Job job = jobOptional.get();
            job.setDescription(updatedContent.getDescription());
            job.setLocation(updatedContent.getLocation());
            job.setTitle(updatedContent.getTitle());
            job.setMaxSalary(updatedContent.getMaxSalary());
            job.setMinSalary(updatedContent.getMinSalary());
            job.setCompanyId(updatedContent.getCompanyId());
            jobRepository.save(job);
            return true;
        }
        return false;
    }
}
