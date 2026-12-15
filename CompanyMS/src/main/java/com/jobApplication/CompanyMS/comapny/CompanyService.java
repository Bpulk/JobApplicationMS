package com.jobApplication.CompanyMS.comapny;

import com.jobApplication.CompanyMS.comapny.dto.ReviewMessage;

import java.util.List;

public interface CompanyService {
    List<Company> getAllComapnies();
    boolean updateCompany (Company company, Long id);
    void createCompany(Company company);
    boolean deleteCompanyById(Long id);
    Company getCompanyById(Long id);
    public void updateCompanyRating(ReviewMessage reviewMessage);
}
