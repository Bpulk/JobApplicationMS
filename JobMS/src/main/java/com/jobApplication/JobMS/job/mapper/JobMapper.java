package com.jobApplication.JobMS.job.mapper;

import com.jobApplication.JobMS.job.Job;
import com.jobApplication.JobMS.job.dto.JobWithCompanyDTO;
import com.jobApplication.JobMS.job.external.Company;
import com.jobApplication.JobMS.job.external.Review;

import java.util.List;

public class JobMapper {
    public static JobWithCompanyDTO mapToJobWithCompanyDto(
            Job job,
            Company company,
            List<Review> review
    ){
        JobWithCompanyDTO jobWithCompanyDTO = new JobWithCompanyDTO();
        jobWithCompanyDTO.setCompany(company);
        jobWithCompanyDTO.setId(job.getId());
        jobWithCompanyDTO.setDescription(job.getDescription());
        jobWithCompanyDTO.setLocation(job.getLocation());
        jobWithCompanyDTO.setTitle(job.getTitle());
        jobWithCompanyDTO.setMinSalary(job.getMinSalary());
        jobWithCompanyDTO.setMaxSalary(job.getMaxSalary());
        jobWithCompanyDTO.setReview(review);
        return jobWithCompanyDTO;
    }
}
